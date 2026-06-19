export interface LifeSafetyCertification {
  objectid?: number;
  opa_account_num?: string;
  address?: string;
  certification_type?: string;
  certification_number?: string;
  certification_date?: string;
  expiration_date?: string;
  certification_status?: string;
  building_name?: string;
  owner_name?: string;
  inspector_company?: string;
  system_type?: string;
  last_inspection_date?: string;
  next_inspection_due?: string;
  compliance_status?: string;
}

export interface PropertyInfo {
  opa_account_num: string;
  location: string;
  owner_1?: string;
  owner_2?: string;
  market_value?: number;
  building_code?: string;
  building_code_description?: string;
  year_built?: number;
  total_area?: number;
}

export interface SearchResult {
  property: PropertyInfo | null;
  certifications: LifeSafetyCertification[];
  error?: string;
}
