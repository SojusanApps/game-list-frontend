import { Loader, Select } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import * as React from "react";

import { useGetGamesDetails, useGetGamesList } from "@/features/games/hooks/gameQueries";
import { useGetUserDetails, useSearchUsers } from "@/features/users/hooks/userQueries";

interface Option {
  value: string;
  label: string;
}

interface EntitySelectProps {
  label: string;
  placeholder: string;
  value: number | undefined;
  /** The name of the chosen entity, known only from the server when the filter comes from the URL. */
  selectedName: string | undefined;
  onChange: (id: number | undefined) => void;
  search: string;
  onSearchChange: (search: string) => void;
  options: Option[];
  isLoading: boolean;
}

/** A select that finds its options on the server by a part of their name. */
function EntitySelect({
  label,
  placeholder,
  value,
  selectedName,
  onChange,
  search,
  onSearchChange,
  options,
  isLoading,
}: Readonly<EntitySelectProps>): React.JSX.Element {
  const selected = value === undefined ? undefined : { value: String(value), label: selectedName ?? `#${value}` };
  const data = selected && options.every(option => option.value !== selected.value) ? [selected, ...options] : options;
  return (
    <Select
      label={label}
      placeholder={placeholder}
      value={selected?.value ?? null}
      onChange={id => onChange(id ? Number(id) : undefined)}
      data={data}
      searchable
      clearable
      searchValue={search}
      onSearchChange={onSearchChange}
      // The server has already matched the options, also by the title in the other language.
      filter={({ options: all }) => all}
      rightSection={isLoading ? <Loader size="xs" /> : undefined}
      w={{ base: "100%", xs: 260 }}
    />
  );
}

interface EntityFilterProps {
  label: string;
  placeholder: string;
  value: number | undefined;
  onChange: (id: number | undefined) => void;
}

/** What to look for: nothing while the field only shows the name of the chosen entity. */
function useEntitySearch(selectedName: string | undefined) {
  const [search, setSearch] = React.useState("");
  const [debounced] = useDebouncedValue(search.trim(), 300);
  return { search, setSearch, term: debounced === selectedName ? "" : debounced };
}

/** Filters by a user, found by a part of the username. */
export function UserFilter({ value, ...props }: Readonly<EntityFilterProps>): React.JSX.Element {
  const { data: user } = useGetUserDetails(value);
  const { search, setSearch, term } = useEntitySearch(user?.username);
  const { data, isFetching } = useSearchUsers(term);
  const options = (data?.results ?? []).map(found => ({ value: String(found.id), label: found.username }));
  return (
    <EntitySelect
      {...props}
      value={value}
      selectedName={user?.username}
      search={search}
      onSearchChange={setSearch}
      options={options}
      isLoading={isFetching}
    />
  );
}

/** Filters by a game, found by a part of its title. */
export function GameFilter({ value, ...props }: Readonly<EntityFilterProps>): React.JSX.Element {
  const { data: game } = useGetGamesDetails(value);
  const { search, setSearch, term } = useEntitySearch(game?.title);
  const { data, isFetching } = useGetGamesList({ title: term }, { enabled: term.length > 1 });
  const options = (term.length > 1 ? (data?.results ?? []) : []).map(found => {
    const year = found.release_date ? new Date(found.release_date).getFullYear() : undefined;
    return { value: String(found.id), label: year ? `${found.title} (${year})` : found.title };
  });
  return (
    <EntitySelect
      {...props}
      value={value}
      selectedName={game?.title}
      search={search}
      onSearchChange={setSearch}
      options={options}
      isLoading={isFetching}
    />
  );
}
