export interface OptibeltCompanyInfo {
  legalName: string;
  shortName: string;
  plantLabel: string;
  siteCode: 'OPM' | 'OMEX';
}

export const getOptibeltCompany = (location?: string): OptibeltCompanyInfo => {
  const normalized = (location || '').toUpperCase().trim();
  if (normalized.includes('OMEX')) {
    return {
      legalName: 'Optibelt de México S. de R.L. de C.V.',
      shortName: 'Optibelt de México',
      plantLabel: 'OMEX — San Juan del Río, Qro.',
      siteCode: 'OMEX',
    };
  }
  return {
    legalName: 'Optibelt Production México S. de R.L. de C.V.',
    shortName: 'Optibelt Production México',
    plantLabel: 'OPM — San Juan del Río, Qro.',
    siteCode: 'OPM',
  };
};
