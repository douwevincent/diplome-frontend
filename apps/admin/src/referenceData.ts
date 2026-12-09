import type { ReferenceKind, ReferenceResource } from '@diplome/api-client';

export interface ReferenceSection {
  kind: ReferenceKind;
  title: string;
  singular: string;
  article: 'le' | 'la';
  description: string;
  labelKey: 'intitule' | 'description';
  searchPlaceholder: string;
  filterAction: string;
}

export type ReferenceCollection = Record<ReferenceKind, ReferenceResource[]>;

export interface ReferenceFilters {
  departementId: string;
  includeDeleted: boolean;
  query: string;
  typeDiplomeId: string;
}

export const referenceSections: ReferenceSection[] = [
  {
    kind: 'departements',
    title: 'Départements',
    singular: 'département',
    article: 'le',
    description:
      'Unités académiques rattachées à l’établissement et utilisées pour structurer les spécialités.',
    labelKey: 'intitule',
    searchPlaceholder: 'ex. INFO ou Informatique',
    filterAction: 'Rechercher',
  },
  {
    kind: 'specialites',
    title: 'Spécialités',
    singular: 'spécialité',
    article: 'la',
    description: 'Disciplines proposées par l’établissement, rattachées à un département.',
    labelKey: 'intitule',
    searchPlaceholder: 'Code ou intitulé (ex. GL)',
    filterAction: 'Filtrer',
  },
  {
    kind: 'types-diplomes',
    title: 'Types de diplômes',
    singular: 'type de diplôme',
    article: 'le',
    description: 'Grades et intitulés officiels délivrés par l’établissement.',
    labelKey: 'description',
    searchPlaceholder: 'ex. ING ou Ingénieur de conception',
    filterAction: 'Rechercher',
  },
  {
    kind: 'parcours',
    title: 'Parcours',
    singular: 'parcours',
    article: 'le',
    description: 'Associations validées entre une spécialité et un type de diplôme délivré.',
    labelKey: 'intitule',
    searchPlaceholder: 'Spécialité ou diplôme',
    filterAction: 'Filtrer',
  },
];

export function isReferenceKind(value: unknown): value is ReferenceKind {
  return referenceSections.some((section) => section.kind === value);
}

function normalize(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .trim();
}

function referenceName(
  kind: ReferenceKind,
  id: number | null | undefined,
  references: ReferenceCollection,
): string {
  if (!id) return '';
  return references[kind].find((item) => item.id === id)?.label ?? '';
}

export function referenceContext(
  kind: ReferenceKind,
  item: ReferenceResource,
  references: ReferenceCollection,
): string[] {
  if (kind === 'specialites' && item.departementId) {
    return [referenceName('departements', item.departementId, references)];
  }

  if (kind === 'parcours') {
    const specialite = references.specialites.find((entry) => entry.id === item.specialiteId);
    return [
      specialite?.label ?? '',
      referenceName('types-diplomes', item.typeDiplomeId, references),
      specialite?.departementId
        ? referenceName('departements', specialite.departementId, references)
        : '',
    ].filter(Boolean);
  }

  return [];
}

export function filterReferenceItems(
  kind: ReferenceKind,
  items: ReferenceResource[],
  references: ReferenceCollection,
  filters: ReferenceFilters,
): ReferenceResource[] {
  const query = normalize(filters.query);
  const departementId = Number(filters.departementId);
  const typeDiplomeId = Number(filters.typeDiplomeId);

  return items.filter((item) => {
    if (!filters.includeDeleted && item.deleted) return false;

    if (kind === 'specialites' && departementId && item.departementId !== departementId) {
      return false;
    }

    if (kind === 'parcours') {
      const specialite = references.specialites.find((entry) => entry.id === item.specialiteId);
      if (departementId && specialite?.departementId !== departementId) return false;
      if (typeDiplomeId && item.typeDiplomeId !== typeDiplomeId) return false;
    }

    if (!query) return true;

    return [item.label, item.labelEn, item.code, ...referenceContext(kind, item, references)]
      .map(normalize)
      .some((value) => value.includes(query));
  });
}

export function activeReferenceCount(
  kind: ReferenceKind,
  references: ReferenceCollection,
): number {
  return references[kind].filter((item) => !item.deleted).length;
}
