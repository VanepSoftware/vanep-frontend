"use client";

import { X } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { isUserNotFound } from "@/lib/admin/feature-flags/messages";
import { MAX_USERS } from "@/lib/admin/feature-flags/settings";
import type { FlagUser } from "@/lib/admin/feature-flags/types";
import { USER_SEARCH_URL, userUrl } from "@/lib/admin/feature-flags/urls";
import {
  USER_SEARCH_MAX_LENGTH,
  userDetail,
  userOptions,
  userSearchBody,
  userSearchTerm,
} from "@/lib/admin/feature-flags/users";
import { fetchJson, isAbortError } from "@/lib/admin/fetch-json";
import { useJsonResource } from "@/lib/admin/use-json-resource";
import { interpolate, t } from "@/lib/l10n";

const texts = t("admin").featureFlags.users;

const SEARCH_DEBOUNCE_MS = 300;

type SearchResult = { status: "loading" } | { status: "error" } | { status: "ready"; data: unknown };

/** Busca 300 ms depois da última tecla; `null` enquanto o texto é curto. */
function useUserSearch(text: string): SearchResult | null {
  const q = userSearchTerm(text);
  const [settled, setSettled] = useState<{ q: string; result: SearchResult } | null>(null);

  useEffect(() => {
    if (q === null) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchJson<unknown>(USER_SEARCH_URL, { method: "POST", body: userSearchBody(q), signal: controller.signal })
        .then((data) => setSettled({ q, result: { status: "ready", data } }))
        .catch((error: unknown) => {
          if (!isAbortError(error)) setSettled({ q, result: { status: "error" } });
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  if (q === null) return null;
  return settled?.q === q ? settled.result : { status: "loading" };
}

type UserPickerProps = { tokens: string[]; onChange: (tokens: string[]) => void };

/** Os usuários escolhidos: busca para adicionar e a lista, com remover. */
export function UserPicker({ tokens, onChange }: UserPickerProps) {
  const inputId = useId();
  const [text, setText] = useState("");
  // Quem veio da busca já tem nome; os outros são lidos pelo token.
  const [found, setFound] = useState<FlagUser[]>([]);
  const result = useUserSearch(text);
  const full = tokens.length >= MAX_USERS;

  const add = (user: FlagUser) => {
    setFound((current) => [...current, user]);
    setText("");
    onChange([...tokens, user.token]);
  };

  return (
    <div className="pl-7.5">
      <label htmlFor={inputId} className="sr-only">
        {texts.searchLabel}
      </label>
      <input
        id={inputId}
        type="text"
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={texts.searchPlaceholder}
        maxLength={USER_SEARCH_MAX_LENGTH}
        disabled={full}
        className="h-10 w-full rounded-[10px] border border-border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-brand disabled:opacity-50"
      />
      {result && !full && (
        <div className="mt-1 rounded-md border border-border bg-popover p-1 shadow-md">
          <SearchResults result={result} chosen={tokens} onAdd={add} />
        </div>
      )}

      <p className="mt-4 text-[13px] text-muted-foreground">
        {interpolate(full ? texts.full : texts.count, { count: tokens.length, max: MAX_USERS })}
      </p>
      <ul className="mt-1 divide-y divide-border">
        {tokens.map((token) => (
          <ChosenUser
            key={token}
            token={token}
            known={found.find((user) => user.token === token) ?? null}
            onRemove={() => onChange(tokens.filter((other) => other !== token))}
          />
        ))}
      </ul>
    </div>
  );
}

function SearchResults({
  result,
  chosen,
  onAdd,
}: {
  result: SearchResult;
  chosen: string[];
  onAdd: (user: FlagUser) => void;
}) {
  if (result.status === "loading") {
    return <p role="status" className="px-3 py-2 text-sm text-muted-foreground">{texts.searching}</p>;
  }
  if (result.status === "error") {
    return <p role="alert" className="px-3 py-2 text-sm text-danger">{texts.searchError}</p>;
  }
  const { users, allChosen } = userOptions(result.data, chosen);
  if (users.length === 0) {
    return (
      <p role="status" className="px-3 py-2 text-sm text-muted-foreground">
        {allChosen ? texts.allChosen : texts.noResults}
      </p>
    );
  }
  return users.map((user) => (
    <button
      key={user.token}
      type="button"
      onClick={() => onAdd(user)}
      className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
    >
      <span className="block font-medium text-foreground">{user.name}</span>
      <span className="block truncate text-[13px] text-muted-foreground">{userDetail(user)}</span>
    </button>
  ));
}

function ChosenUser({ token, known, onRemove }: { token: string; known: FlagUser | null; onRemove: () => void }) {
  const { state } = useJsonResource<FlagUser>(known ? null : userUrl(token));
  const user = known ?? (state.status === "ready" ? state.data : null);

  let name: string = texts.loading;
  if (user) name = user.name;
  else if (state.status === "error") name = isUserNotFound(state.error) ? texts.notFound : texts.loadError;

  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-foreground">{name}</span>
        <span className="block truncate text-[13px] text-muted-foreground">
          {user ? userDetail(user) : interpolate(texts.token, { token })}
        </span>
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={interpolate(texts.remove, { name: user ? user.name : token })}
        className="flex h-8 w-8 flex-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </li>
  );
}
