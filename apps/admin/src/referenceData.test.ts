import { describe, expect, it } from 'vitest';
import type { ReferenceResource } from '@diplome/api-client';
import {
  filterReferenceItems,
  type ReferenceCollection,
  type ReferenceFilters,
} from './referenceData';

const baseFilters: ReferenceFilters = {
  departementId: '',
  includeDeleted: false,
  query: '',
  typeDiplomeId: '',
};

function reference(id: number, label: string, values: Partial<ReferenceResource> = {}) {
  return { id, label, deleted: false, ...values } satisfies ReferenceResource;
}

const references: ReferenceCollection = {
  departements: [
    reference(1, 'Informatique et Télécommunications', { code: 'INFO' }),
    reference(2, 'Génie Civil et Architecture', { code: 'GC' }),
  ],
  specialites: [
    reference(10, 'Génie logiciel', {
      code: 'GL',
      departementId: 1,
      labelEn: 'Software Engineering',
    }),
    reference(11, 'Bâtiment et Travaux Publics', { code: 'BAT', departementId: 2 }),
  ],
  'types-diplomes': [
    reference(20, 'Diplôme d’ingénieur de conception', { code: 'ING' }),
    reference(21, 'Licence professionnelle', { code: 'LIC' }),
  ],
  parcours: [
    reference(30, 'Génie logiciel', { specialiteId: 10, typeDiplomeId: 20 }),
    reference(31, 'Bâtiment et Travaux Publics', { specialiteId: 11, typeDiplomeId: 21 }),
    reference(32, 'Ancien parcours', {
      deleted: true,
      specialiteId: 10,
      typeDiplomeId: 20,
    }),
  ],
};

describe('filterReferenceItems', () => {
  it('combine le filtre département et le filtre type pour les parcours', () => {
    const filtered = filterReferenceItems('parcours', references.parcours, references, {
      ...baseFilters,
      departementId: '1',
      typeDiplomeId: '20',
    });

    expect(filtered.map((item) => item.id)).toEqual([30]);
  });

  it('respecte le filtre sur les éléments supprimés', () => {
    const activeOnly = filterReferenceItems('parcours', references.parcours, references, {
      ...baseFilters,
      departementId: '1',
    });
    const withDeleted = filterReferenceItems('parcours', references.parcours, references, {
      ...baseFilters,
      departementId: '1',
      includeDeleted: true,
    });

    expect(activeOnly.map((item) => item.id)).toEqual([30]);
    expect(withDeleted.map((item) => item.id)).toEqual([30, 32]);
  });

  it('recherche dans le parcours et dans ses relations', () => {
    const filtered = filterReferenceItems('parcours', references.parcours, references, {
      ...baseFilters,
      query: 'civil',
    });

    expect(filtered.map((item) => item.id)).toEqual([31]);
  });

  it('recherche aussi dans la traduction anglaise', () => {
    const filtered = filterReferenceItems('specialites', references.specialites, references, {
      ...baseFilters,
      query: 'software',
    });

    expect(filtered.map((item) => item.id)).toEqual([10]);
  });
});
