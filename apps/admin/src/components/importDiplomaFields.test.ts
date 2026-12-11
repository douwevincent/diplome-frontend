import type { ImportField } from '@diplome/api-client';
import { describe, expect, it } from 'vitest';
import { placeStudentFieldsFirst } from './importDiplomaFields';

const fields: ImportField[] = [
  { key: 'numero_diplome', label: 'Numéro du diplôme', required: true },
  { key: 'matricule', label: "Matricule de l'étudiant", required: true },
  { key: 'session', label: 'Session', required: true },
  { key: 'nom', label: "Nom de l'étudiant", required: true },
  { key: 'mention', label: 'Mention', required: true },
  { key: 'date_naissance', label: 'Date de naissance', required: true },
  { key: 'annee_delivrance', label: 'Année de délivrance', required: true },
  { key: 'lieu_naissance', label: 'Lieu de naissance', required: true },
];

describe('placeStudentFieldsFirst', () => {
  it('places student fields first while preserving the order of other fields', () => {
    expect(placeStudentFieldsFirst(fields).map((field) => field.key)).toEqual([
      'matricule',
      'nom',
      'date_naissance',
      'lieu_naissance',
      'numero_diplome',
      'session',
      'mention',
      'annee_delivrance',
    ]);
  });

  it('keeps every field when some student fields are absent', () => {
    const partialFields = fields.filter(
      (field) => field.key !== 'nom' && field.key !== 'lieu_naissance',
    );

    expect(placeStudentFieldsFirst(partialFields).map((field) => field.key)).toEqual([
      'matricule',
      'date_naissance',
      'numero_diplome',
      'session',
      'mention',
      'annee_delivrance',
    ]);
  });
});
