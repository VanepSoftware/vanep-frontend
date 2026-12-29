import { describe, expect, it } from "vitest";

import { contractBanner, deliveryFailedOnTurn, deliveryFailedParty } from "@/lib/admin/contracts/banner";
import { changesOnItsOwn, contractDocuments, contractOrigin, contractTitle, itemsSummary } from "@/lib/admin/contracts/details";
import { plainText, richText } from "@/lib/admin/contracts/rich-text";
import { type SignatureStep, signatureAside, signatureSteps } from "@/lib/admin/contracts/signature-steps";
import type { Contract, SignatureSendFailureCode } from "@/lib/admin/contracts/types";

import {
  NOW,
  contract,
  contractDocument,
  contractItem,
  contractSignature,
  signedContract,
} from "./fixtures/contracts";

const ENABLED = { signingDisabled: false };

/** O estado, o título e o texto de cada passo, para comparar com o canvas. */
function stepsOf(value: Contract) {
  return signatureSteps(value, NOW)!.map((step: SignatureStep) => ({
    state: step.state,
    title: step.title,
    detail: plainText(step.detail),
  }));
}

const notSent = contractSignature({ status: "NOT_SENT", sentAt: null, deadlineAt: null });
const awaitingDriver = contractSignature({
  status: "AWAITING_DRIVER",
  clientSignedAt: "2026-12-03T18:10:00Z",
  deadlineAt: "2026-12-05T18:10:00Z",
});

describe("richText", () => {
  it("marks the strong values and keeps unknown placeholders", () => {
    expect(richText("{a} tem até {b} ({c}) {d}", { a: "Ana", b: "05/12", c: "faltam 2 h" }, ["b"])).toEqual([
      { text: "Ana tem até " },
      { text: "05/12", strong: true },
      { text: " (faltam 2 h) {d}" },
    ]);
    expect(plainText(richText("sem nada", {}))).toBe("sem nada");
  });
});

describe("contractBanner", () => {
  it("asks to generate the document again", () => {
    const banner = contractBanner(contract({ document: contractDocument({ status: "FAILED" }) }), ENABLED);
    expect(banner).toMatchObject({
      kind: "documentFailed",
      tone: "danger",
      role: "alert",
      title: "Falha ao gerar o documento",
      actions: [{ action: "retryDocument", primary: true }],
    });
  });

  describe("send failure", () => {
    const failedWith = (sendFailureCode: SignatureSendFailureCode) =>
      contractBanner(
        contract({ signature: contractSignature({ status: "SEND_FAILED", sentAt: null, sendFailureCode }) }),
        ENABLED,
      );
    const send = { action: "sendForSignature", primary: true };

    it("names the client whose e-mail was refused and links to the clients", () => {
      expect(failedWith("INVALID_CLIENT_EMAIL")).toMatchObject({
        kind: "sendFailed",
        body: expect.stringMatching(/^O serviço de assinatura recusou o e-mail de Camila Duarte, o responsável\./),
        actions: [send, { action: "viewClient" }],
      });
    });

    it("names the driver whose e-mail was refused and links to the driver", () => {
      expect(failedWith("INVALID_DRIVER_EMAIL")).toMatchObject({
        body: expect.stringMatching(/^O serviço de assinatura recusou o e-mail de Fernanda Dias, o motorista\./),
        actions: [send, { action: "viewDriver" }],
      });
    });

    it("links to both parties when the service did not say whose e-mail it was", () => {
      expect(failedWith("INVALID_SIGNER_EMAIL")).toMatchObject({
        body: expect.stringMatching(/^O serviço de assinatura recusou os e-mails das partes, ou não disse de qual/),
        actions: [send, { action: "viewClient" }, { action: "viewDriver" }],
      });
    });

    it("only offers to send again for other failures", () => {
      expect(failedWith("PROVIDER_UNAVAILABLE")).toMatchObject({
        body: expect.stringMatching(/^O serviço de assinatura não aceitou/),
        actions: [send],
      });
    });
  });

  it("offers to send or cancel a contract never sent", () => {
    expect(contractBanner(contract({ signature: notSent }), ENABLED)).toMatchObject({
      kind: "notSent",
      tone: "warning",
      actions: [{ action: "sendForSignature", primary: true }, { action: "cancel" }],
    });
  });

  it("shows no banner while the send is queued", () => {
    expect(contractBanner(contract({ signature: { ...notSent, sendRequested: true } }), ENABLED)).toBeNull();
  });

  it("switches to the disabled banner after the 409 and still lets send again", () => {
    expect(contractBanner(contract({ signature: notSent }), { signingDisabled: true })).toMatchObject({
      kind: "signingDisabled",
      tone: "neutral",
      title: "Assinatura ainda não liberada para este motorista",
      actions: [{ action: "sendForSignature", primary: true }],
    });
  });

  it("drops the disabled banner once a new send is accepted", () => {
    const requested = contract({ signature: { ...notSent, sendRequested: true } });
    expect(contractBanner(requested, { signingDisabled: true })).toBeNull();
  });

  it("warns about a document gone from Autentique", () => {
    const missing = contractSignature({ documentMissingAt: "2026-12-03T12:20:00Z" });
    expect(contractBanner(contract({ signature: missing }), ENABLED)).toMatchObject({
      kind: "documentMissing",
      actions: [{ action: "cancel" }],
    });
  });

  it("warns about the undelivered e-mail of the party on turn only", () => {
    const driverFailed = { ...awaitingDriver, deliveryFailedAt: "2026-12-03T18:12:00Z" };
    const banner = contractBanner(contract({ signature: driverFailed }), ENABLED);
    expect(banner).toMatchObject({ kind: "deliveryFailed", actions: [{ action: "viewDriver" }] });
    expect(banner?.body).toContain("Fernanda Dias");

    const clientFailedBefore = { ...awaitingDriver, deliveryFailedAt: "2026-12-03T17:40:00Z" };
    expect(contractBanner(contract({ signature: clientFailedBefore }), ENABLED)).toBeNull();

    const clientTurn = contractSignature({ deliveryFailedAt: "2026-12-03T17:40:00Z" });
    expect(contractBanner(contract({ signature: clientTurn }), ENABLED)?.actions).toEqual([{ action: "viewClient" }]);
  });

  it("shows nothing when nobody needs the team", () => {
    expect(contractBanner(contract(), ENABLED)).toBeNull();
    expect(contractBanner(signedContract(), ENABLED)).toBeNull();
  });

  it("tells whose e-mail failed", () => {
    expect(deliveryFailedParty(contractSignature())).toBeNull();
    expect(deliveryFailedParty(contractSignature({ deliveryFailedAt: "2026-12-03T17:40:00Z" }))).toBe("client");
    expect(deliveryFailedParty({ ...awaitingDriver, deliveryFailedAt: "2026-12-03T18:12:00Z" })).toBe("driver");
    expect(deliveryFailedOnTurn(contract({ signature: null }))).toBeNull();
  });
});

describe("signatureSteps", () => {
  it("has no steps for a contract made by the team", () => {
    expect(signatureSteps(contract({ document: null, signature: null }), NOW)).toBeNull();
  });

  it("shows the document being generated", () => {
    const steps = stepsOf(contract({ document: contractDocument({ status: "PENDING" }), signature: notSent }));
    expect(steps.map((step) => step.state)).toEqual(["current", "pending", "pending", "pending", "pending"]);
    expect(steps[1]).toEqual({ state: "pending", title: "Envio para assinatura", detail: "Logo depois do documento" });
  });

  it("explains a failed document", () => {
    const failed = contractDocument({
      status: "FAILED",
      failedAt: "2026-12-02T17:35:00Z",
      failureCode: "STORAGE_FAILED",
    });
    expect(stepsOf(contract({ document: failed, signature: notSent }))[0]).toEqual({
      state: "failed",
      title: "Documento não gerado",
      detail: "A fila desistiu em 02/12 às 14:35 · erro ao gravar o arquivo (STORAGE_FAILED)",
    });
    const bare = contractDocument({ status: "FAILED" });
    expect(stepsOf(contract({ document: bare, signature: notSent }))[0].detail).toBe("O PDF não foi gerado.");
  });

  it("shows the document ready and the send not done", () => {
    const steps = stepsOf(contract({ signature: notSent }));
    expect(steps[0]).toEqual({
      state: "done",
      title: "Documento gerado",
      detail: "Modelo de contrato v3 · 03/12 às 14:31",
    });
    expect(steps[1]).toEqual({
      state: "missed",
      title: "Não enviado",
      detail: "O documento ficou pronto com a assinatura eletrônica desligada.",
    });
  });

  it("shows the send queued and the send failed", () => {
    expect(stepsOf(contract({ signature: { ...notSent, sendRequested: true } }))[1].title).toBe("Enviando para assinatura");
    const failed = contractSignature({ status: "SEND_FAILED", sentAt: null, sendFailureCode: "INVALID_DRIVER_EMAIL" });
    expect(stepsOf(contract({ signature: failed }))[1]).toEqual({
      state: "failed",
      title: "Envio para assinatura falhou",
      detail: "E-mail do motorista recusado pelo serviço de assinatura (INVALID_DRIVER_EMAIL). Nenhuma parte recebeu o link.",
    });
  });

  it("highlights the client's deadline", () => {
    const client = signatureSteps(contract({ clientName: "Helena Costa" }), NOW)![2];
    expect(client.state).toBe("current");
    expect(client.detail).toEqual([
      { text: "Helena Costa tem até " },
      { text: "05/12 às 14:32", strong: true },
      {
        text: " (faltam 24 h). Sem assinatura até lá, o contrato é cancelado e as duas partes são avisadas.",
      },
    ]);
    expect(stepsOf(contract())[1].detail).toBe(
      "03/12 às 14:32 · as partes assinam pelo app ou pelo e-mail do serviço de assinatura",
    );
  });

  it("waits for a party without a deadline", () => {
    const steps = stepsOf(contract({ signature: contractSignature({ deadlineAt: null }) }));
    expect(steps[2].detail).toBe("Aguardando a assinatura de Camila Duarte.");
  });

  it("shows the driver's turn with the undelivered e-mail inside the step", () => {
    const signature = { ...awaitingDriver, deliveryFailedAt: "2026-12-03T18:12:00Z" };
    const steps = signatureSteps(contract({ signature }), NOW)!;
    expect(plainText(steps[2].detail)).toBe("Camila Duarte · 03/12 às 15:10");
    expect(steps[3].title).toBe("Aguardando o motorista");
    expect(plainText(steps[3].detail)).toBe(
      "Fernanda Dias tem até 05/12 às 15:10 (faltam 24 h). Fernanda Dias recebeu um push quando chegou a vez de assinar.",
    );
    expect(steps[3].note).toEqual({
      tone: "warning",
      text: "O e-mail de assinatura não chegou a Fernanda em 03/12 às 15:12. A pessoa ainda assina pelo app.",
    });
    expect(steps[2].note).toBeUndefined();
  });

  it("shows the document gone from Autentique in the step on turn", () => {
    const client = contractSignature({ documentMissingAt: "2026-12-03T12:20:00Z" });
    const driver = { ...awaitingDriver, documentMissingAt: "2026-12-03T12:20:00Z" };
    const expected = {
      state: "failed",
      title: "Documento não existe mais na Autentique",
      detail: "Desde 03/12 às 09:20. A Vanep consulta de novo a cada 6 h; se ele voltar, o contrato segue normalmente.",
    };
    expect(stepsOf(contract({ signature: client }))[2]).toEqual(expected);
    expect(stepsOf(contract({ signature: driver }))[3]).toEqual(expected);
  });

  it("shows the contract finishing and signed", () => {
    const finishing = contractSignature({
      status: "FINISHING",
      clientSignedAt: "2026-12-03T18:10:00Z",
      driverSignedAt: "2026-12-04T11:42:00Z",
      deadlineAt: null,
    });
    const steps = stepsOf(contract({ signature: finishing }));
    expect(steps[3]).toEqual({ state: "done", title: "Motorista assinou", detail: "Fernanda Dias · 04/12 às 08:42" });
    expect(steps[4].title).toBe("Finalizando o contrato");

    const signed = signedContract();
    expect(stepsOf(signed)[4]).toEqual({
      state: "done",
      title: "Contrato assinado",
      detail: "PDF assinado guardado e vaga confirmada",
    });
    const withFinish = signedContract({
      signature: { ...signed.signature!, finishedAt: "2026-12-04T11:43:00Z" },
    });
    expect(stepsOf(withFinish)[4].detail).toBe("PDF assinado guardado e vaga confirmada · 04/12 às 08:43");
  });

  it("shows a refusal by the client with the note only the team sees", () => {
    const refused = contract({
      status: "CANCELLED",
      clientName: "Helena Costa",
      signature: contractSignature({
        status: "CANCELLED",
        deadlineAt: null,
        cancelReason: "CLIENT_REFUSED",
        refusalReason: "OTHER",
        refusalNote: " Vamos mudar de cidade. ",
        cancelledAt: "2026-12-03T18:02:00Z",
      }),
    });
    const steps = signatureSteps(refused, NOW)!;
    expect(steps[2]).toMatchObject({ state: "failed", title: "Recusado pelo responsável" });
    expect(plainText(steps[2].detail)).toBe("Helena Costa recusou em 03/12 às 15:02 · motivo: outro");
    expect(steps[2].quote).toEqual({
      label: "Nota de Helena · só a equipe Vanep vê",
      text: "“Vamos mudar de cidade.”",
    });
    expect(stepsOf(refused)[3]).toEqual({
      state: "missed",
      title: "Motorista não assinou",
      detail: "O contrato foi cancelado antes da vez do motorista.",
    });
    expect(stepsOf(refused)[4]).toEqual({
      state: "failed",
      title: "Contrato cancelado",
      detail: "03/12 às 15:02 · a assinatura foi bloqueada na Autentique e a outra parte foi avisada",
    });
  });

  it("shows a refusal by the driver without the date when the API does not send it", () => {
    const refused = contract({
      status: "CANCELLED",
      signature: {
        ...awaitingDriver,
        status: "CANCELLED",
        cancelReason: "DRIVER_REFUSED",
        refusalReason: "NO_SEATS",
      },
    });
    const steps = signatureSteps(refused, NOW)!;
    expect(plainText(steps[3].detail)).toBe("Fernanda Dias recusou · motivo: não há mais vaga na van");
    expect(steps[3].quote).toBeUndefined();
    expect(plainText(steps[4].detail)).toBe("A assinatura foi bloqueada na Autentique e a outra parte foi avisada");
  });

  it("shows the deadline that ran out on each party", () => {
    const base = contractSignature({ status: "CANCELLED", deadlineAt: null, cancelReason: "SIGNATURE_EXPIRED" });
    const onClient = stepsOf(contract({ status: "CANCELLED", signature: base }));
    expect(onClient[2]).toEqual({
      state: "missed",
      title: "Responsável não assinou a tempo",
      detail: "O prazo terminou sem a assinatura.",
    });
    const onDriver = stepsOf(
      contract({
        status: "CANCELLED",
        signature: { ...base, clientSignedAt: "2026-12-03T18:10:00Z", cancelledAt: "2026-12-05T18:11:00Z" },
      }),
    );
    expect(onDriver[3].title).toBe("Motorista não assinou a tempo");
    expect(onDriver[4].detail).toBe(
      "05/12 às 15:11 · prazo para assinar terminou · as duas partes foram avisadas. Para contratar de novo, a família faz uma nova solicitação.",
    );
  });

  it("shows the slot taken after both signatures", () => {
    const slotTaken = contract({
      status: "CANCELLED",
      items: [contractItem({ dependentName: "Pedro Costa" })],
      signature: contractSignature({
        status: "CANCELLED",
        clientSignedAt: "2026-12-03T18:10:00Z",
        driverSignedAt: "2026-12-04T11:42:00Z",
        deadlineAt: null,
        signedPdfSha256: null,
        cancelReason: "SLOT_TAKEN",
        cancelledAt: "2026-12-04T11:43:00Z",
      }),
    });
    const steps = signatureSteps(slotTaken, NOW)!;
    expect(steps[4]).toMatchObject({ state: "failed", title: "Contrato cancelado: vaga já preenchida" });
    expect(plainText(steps[4].detail)).toBe(
      "04/12 às 08:43 · outro contrato de Pedro Costa, para os mesmos dias e trechos, foi concluído antes. As duas partes foram avisadas.",
    );
    expect(steps[4].note?.tone).toBe("neutral");
  });

  it("shows a contract the team cancelled before the send", () => {
    const cancelled = contract({
      status: "CANCELLED",
      signature: { ...notSent, status: "CANCELLED", cancelReason: "ADMIN_CANCELLED" },
    });
    const steps = stepsOf(cancelled);
    expect(steps[1]).toEqual({ state: "missed", title: "Não enviado", detail: "O contrato foi cancelado antes do envio." });
    expect(steps[2]).toEqual({ state: "missed", title: "Responsável não assinou", detail: "O contrato foi cancelado antes." });
    expect(steps[4].detail).toBe("Cancelado pela equipe Vanep · as partes foram avisadas");
  });

  it("shows when the contract starts or ends next to the title", () => {
    expect(signatureAside(signedContract())).toBe("Começa em 01/02/2027");
    expect(signatureAside(signedContract({ status: "ACTIVE" }))).toBe("Até 18/12/2027");
    expect(signatureAside(signedContract({ status: "SUSPENDED" }))).toBe("Até 18/12/2027");
    expect(signatureAside(contract())).toBeNull();
  });
});

describe("contract details", () => {
  it("names the contract and where it came from", () => {
    expect(contractTitle(contract())).toBe("Camila Duarte e Fernanda Dias");
    expect(contractOrigin(contract())).toBe("gerado no aceite da proposta em 03/12/2026");
    expect(contractOrigin(contract({ document: null, signature: null }))).toBe("criado pela equipe em 03/12/2026");
    expect(itemsSummary(contract())).toBe(
      "1 aluno · fotos dos dados do aceite: não mudam se o cadastro mudar",
    );
  });

  it("links the PDFs that exist and explains the others", () => {
    expect(contractDocuments(contract(), NOW)).toEqual([
      {
        key: "contract",
        name: "Contrato (PDF)",
        detail: "Modelo de contrato v3 · gerado em 03/12 às 14:31",
        href: "/api/admin/contracts/6937879e-2b1f-4c5a-9d3e-7f8a1b2c3d4e/document?v=pdf-sha",
      },
      {
        key: "signed",
        name: "Contrato assinado (PDF)",
        detail: "Fica disponível quando as duas partes assinarem",
        href: null,
      },
    ]);

    const signed = contractDocuments(
      signedContract({
        token: "c1",
        signature: { ...signedContract().signature!, finishedAt: "2026-12-04T11:43:00Z" },
      }),
      NOW,
    )[1];
    expect(signed).toEqual({
      key: "signed",
      name: "Contrato assinado (PDF)",
      detail: "Com as duas assinaturas e o registro de autenticidade · 04/12 às 08:43",
      href: "/api/admin/contracts/c1/document/signed?v=signed-sha",
    });
  });

  it.each<[string, Contract, string, string]>([
    ["generating", contract({ document: contractDocument({ status: "PENDING" }) }), "Sendo gerado agora", "Fica disponível quando as duas partes assinarem"],
    ["failed", contract({ document: contractDocument({ status: "FAILED" }) }), "Não foi gerado", "Fica disponível quando as duas partes assinarem"],
    [
      "finishing",
      contract({ signature: contractSignature({ status: "FINISHING" }) }),
      "Modelo de contrato v3 · gerado em 03/12 às 14:31",
      "Sendo guardado: as duas partes assinaram",
    ],
    [
      "cancelled",
      contract({ status: "CANCELLED", signature: contractSignature({ status: "CANCELLED" }) }),
      "Modelo de contrato v3 · gerado em 03/12 às 14:31",
      "Não existe: o contrato foi cancelado antes das assinaturas",
    ],
    [
      "cancelled after signing",
      contract({
        status: "CANCELLED",
        signature: contractSignature({
          status: "CANCELLED",
          clientSignedAt: "2026-12-03T18:10:00Z",
          driverSignedAt: "2026-12-04T11:42:00Z",
          signedPdfSha256: "signed-sha",
          cancelReason: "SLOT_TAKEN",
        }),
      }),
      "Modelo de contrato v3 · gerado em 03/12 às 14:31",
      "Indisponível para download: contrato cancelado (guardado apenas como registro interno)",
    ],
    [
      "made by the team",
      contract({ document: null, signature: null }),
      "Não existe: o contrato foi criado pela equipe",
      "Não existe: o contrato foi criado pela equipe",
    ],
  ])("explains the PDFs of a contract %s", (_name, value, pdf, signed) => {
    const [first, second] = contractDocuments(value, NOW);
    expect([first.detail, second.detail]).toEqual([pdf, signed]);
    expect(second.href).toBeNull();
  });

  it("reads again only while the contract changes on its own", () => {
    expect(changesOnItsOwn(contract({ document: contractDocument({ status: "PENDING" }) }))).toBe(true);
    expect(changesOnItsOwn(contract({ signature: contractSignature({ status: "FINISHING" }) }))).toBe(true);
    expect(changesOnItsOwn(contract({ signature: { ...notSent, sendRequested: true } }))).toBe(true);
    expect(changesOnItsOwn(contract({ signature: notSent }))).toBe(false);
    expect(changesOnItsOwn(contract())).toBe(false);
  });
});
