import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '../components/ui/button';
import { SelectField } from '../components/ui/select-field';
import { TextField } from '../components/ui/text-field';
import { categoryLabel } from './event-card';
import { EVENT_CATEGORIES } from './events-api';

export const FILTER_KEYS = ['name', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice'] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
type Filters = Record<FilterKey, string>;

const CATEGORY_OPTIONS = [
  { value: '', label: 'All categories' },
  ...EVENT_CATEGORIES.map((category) => ({ value: category, label: categoryLabel(category) })),
];

export function hasFilters(params: URLSearchParams): boolean {
  return FILTER_KEYS.some((key) => params.get(key)?.trim());
}

/**
 * The search form. The URL is the source of truth: the form starts from it, and Search writes
 * the non-blank fields back to it. The page re-mounts this form (key = query string) whenever
 * the URL changes, e.g. on Back or Clear, so the fields always match the results shown.
 */
export function SearchFilters() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState<Filters>(
    () => Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) ?? ''])) as Filters,
  );

  const bind = (key: FilterKey) => ({
    value: filters[key],
    onChange: (e: { target: { value: string } }) => setFilters((f) => ({ ...f, [key]: e.target.value })),
  });

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const key of FILTER_KEYS) {
      const value = filters[key].trim();
      if (value) next.set(key, value);
    }
    setParams(next);
  }

  return (
    <form
      onSubmit={search}
      role="search"
      aria-label="Search events"
      className="mb-8 rounded-card border border-line bg-surface p-5 shadow-xs"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField label="Name" placeholder="e.g. Jazz" {...bind('name')} />
        <TextField label="Venue" placeholder="e.g. Stadium" {...bind('venue')} />
        <SelectField label="Category" options={CATEGORY_OPTIONS} {...bind('category')} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Min price ($)" type="number" min={0} step="0.01" inputMode="decimal" {...bind('minPrice')} />
          <TextField label="Max price ($)" type="number" min={0} step="0.01" inputMode="decimal" {...bind('maxPrice')} />
        </div>
        <TextField label="From" type="date" {...bind('from')} />
        <TextField label="To" type="date" {...bind('to')} />
        <div className="flex items-end gap-2 sm:col-span-2">
          <Button type="submit">Search</Button>
          {hasFilters(params) && (
            <Button variant="ghost" onClick={() => setParams(new URLSearchParams())}>
              Clear filters
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
