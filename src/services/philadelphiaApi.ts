import { LifeSafetyCertification, PropertyInfo, SearchResult } from '@/types/certifications';

const CARTO_BASE_URL = 'https://phl.carto.com/api/v2/sql';

/**
 * Searches for life safety certifications by OPA number
 * Data sources from Philadelphia Open Data via Carto
 */
export async function searchByOpaNumber(opaNumber: string): Promise<SearchResult> {
  try {
    // Clean up OPA number (remove spaces, dashes)
    const cleanOpa = opaNumber.replace(/[^0-9]/g, '');

    if (!cleanOpa || cleanOpa.length < 8) {
      return {
        property: null,
        certifications: [],
        error: 'Please enter a valid OPA number (at least 8 digits)'
      };
    }

    // Format OPA number with dashes (e.g., 123-45-6789)
    const formattedOpa = cleanOpa.length >= 9
      ? `${cleanOpa.slice(0, 3)}-${cleanOpa.slice(3, 5)}-${cleanOpa.slice(5)}`
      : cleanOpa;

    // Fetch property information and certifications in parallel
    const [property, certifications] = await Promise.all([
      fetchPropertyInfo(formattedOpa, cleanOpa),
      fetchCertifications(formattedOpa, cleanOpa)
    ]);

    return {
      property,
      certifications,
    };
  } catch (error) {
    console.error('Error searching for certifications:', error);
    return {
      property: null,
      certifications: [],
      error: error instanceof Error ? error.message : 'Failed to fetch data'
    };
  }
}

/**
 * Fetches property information from OPA dataset
 */
async function fetchPropertyInfo(formattedOpa: string, cleanOpa: string): Promise<PropertyInfo | null> {
  try {
    // Try multiple possible table names and column names for OPA properties
    const queries = [
      `SELECT * FROM opa_properties_public WHERE parcel_number = '${formattedOpa}' OR parcel_number = '${cleanOpa}' LIMIT 1`,
      `SELECT * FROM opa_properties_public WHERE opa_account_num = '${formattedOpa}' OR opa_account_num = '${cleanOpa}' LIMIT 1`,
    ];

    for (const query of queries) {
      try {
        const response = await fetch(`${CARTO_BASE_URL}?q=${encodeURIComponent(query)}`);

        if (!response.ok) {
          continue;
        }

        const data = await response.json();

        if (data.rows && data.rows.length > 0) {
          const row = data.rows[0];
          return {
            opa_account_num: row.parcel_number || row.opa_account_num || formattedOpa,
            location: row.location || row.address || 'Address not available',
            owner_1: row.owner_1 || row.owner,
            owner_2: row.owner_2,
            market_value: row.market_value,
            building_code: row.building_code,
            building_code_description: row.building_code_description || row.building_code_desc,
            year_built: row.year_built,
            total_area: row.total_area,
          };
        }
      } catch (err) {
        console.warn('Query failed, trying next:', err);
        continue;
      }
    }

    // If no property found, return basic info
    return {
      opa_account_num: formattedOpa,
      location: 'Property information not available',
    };
  } catch (error) {
    console.error('Error fetching property info:', error);
    return null;
  }
}

/**
 * Fetches life safety certifications from various certification datasets
 */
async function fetchCertifications(formattedOpa: string, cleanOpa: string): Promise<LifeSafetyCertification[]> {
  try {
    const certifications: LifeSafetyCertification[] = [];

    // Try multiple possible table names for certifications
    const tableNames = [
      'life_safety_certifications',
      'building_certifications',
      'certifications',
      'li_certifications',
    ];

    for (const tableName of tableNames) {
      try {
        const query = `SELECT * FROM ${tableName} WHERE opa_account_num = '${formattedOpa}' OR opa_account_num = '${cleanOpa}'`;
        const response = await fetch(`${CARTO_BASE_URL}?q=${encodeURIComponent(query)}`);

        if (!response.ok) {
          continue;
        }

        const data = await response.json();

        if (data.rows && data.rows.length > 0) {
          certifications.push(...data.rows.map((row: any) => ({
            objectid: row.objectid,
            opa_account_num: row.opa_account_num,
            address: row.address,
            certification_type: row.certification_type || row.cert_type,
            certification_number: row.certification_number || row.cert_number,
            certification_date: row.certification_date || row.cert_date,
            expiration_date: row.expiration_date || row.exp_date,
            certification_status: row.certification_status || row.status,
            building_name: row.building_name,
            owner_name: row.owner_name,
            inspector_company: row.inspector_company || row.inspector,
            system_type: row.system_type,
            last_inspection_date: row.last_inspection_date,
            next_inspection_due: row.next_inspection_due,
            compliance_status: row.compliance_status,
          })));
          break; // Found data, no need to try other tables
        }
      } catch (err) {
        console.warn(`Table ${tableName} query failed:`, err);
        continue;
      }
    }

    return certifications;
  } catch (error) {
    console.error('Error fetching certifications:', error);
    return [];
  }
}

/**
 * Gets information about certification requirements
 */
export function getCertificationRequirements(): Array<{
  type: string;
  description: string;
  frequency: string;
}> {
  return [
    {
      type: 'Fire Sprinkler/Alarm Systems',
      description: 'Buildings with fire sprinkler systems or hard-wired fire alarm systems',
      frequency: 'Annual inspection required'
    },
    {
      type: 'Façade Inspection',
      description: 'Buildings over 60 feet in height',
      frequency: 'Inspection every 5 years'
    },
    {
      type: 'Fire Escapes & Private Bridges',
      description: 'Buildings with fire escapes or private bridges',
      frequency: 'Inspection every 5 years'
    },
    {
      type: 'Pier Inspection',
      description: 'Non-vacant piers',
      frequency: 'Inspection every 3 years'
    }
  ];
}
