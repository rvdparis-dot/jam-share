import { useState } from 'react';
import { Search, Building2, AlertCircle, CheckCircle, Clock, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { searchByOpaNumber, getCertificationRequirements } from '@/services/philadelphiaApi';
import { SearchResult } from '@/types/certifications';

const CertificationTracker = () => {
  const [opaNumber, setOpaNumber] = useState('');
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async () => {
    if (!opaNumber.trim()) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await searchByOpaNumber(opaNumber);
      setSearchResult(result);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResult({
        property: null,
        certifications: [],
        error: 'An unexpected error occurred'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const getStatusColor = (status: string | undefined) => {
    if (!status) return 'secondary';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('active') || statusLower.includes('valid') || statusLower.includes('compliant')) {
      return 'default';
    }
    if (statusLower.includes('expired') || statusLower.includes('overdue')) {
      return 'destructive';
    }
    return 'secondary';
  };

  const requirements = getCertificationRequirements();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/10">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Building2 className="h-10 w-10 text-primary" />
            <h1 className="text-4xl font-bold">Philadelphia Life Safety Certification Tracker</h1>
          </div>
          <p className="text-muted-foreground text-lg">
            Search for building safety certifications by OPA (Office of Property Assessment) number
          </p>
        </div>

        {/* Search Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Search by OPA Number</CardTitle>
            <CardDescription>
              Enter the property's OPA account number (e.g., 123-45-6789 or 123456789)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="Enter OPA number..."
                value={opaNumber}
                onChange={(e) => setOpaNumber(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1"
              />
              <Button onClick={handleSearch} disabled={isLoading}>
                <Search className="mr-2 h-4 w-4" />
                {isLoading ? 'Searching...' : 'Search'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Loading State */}
        {isLoading && (
          <Card className="mb-8">
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64 mt-2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        )}

        {/* Error State */}
        {searchResult?.error && !isLoading && (
          <Alert variant="destructive" className="mb-8">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{searchResult.error}</AlertDescription>
          </Alert>
        )}

        {/* Results */}
        {searchResult && !isLoading && !searchResult.error && (
          <>
            {/* Property Information */}
            {searchResult.property && (
              <Card className="mb-8">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Property Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">OPA Number</p>
                      <p className="font-semibold">{searchResult.property.opa_account_num}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Address</p>
                      <p className="font-semibold">{searchResult.property.location}</p>
                    </div>
                    {searchResult.property.owner_1 && (
                      <div>
                        <p className="text-sm text-muted-foreground">Owner</p>
                        <p className="font-semibold">{searchResult.property.owner_1}</p>
                      </div>
                    )}
                    {searchResult.property.year_built && (
                      <div>
                        <p className="text-sm text-muted-foreground">Year Built</p>
                        <p className="font-semibold">{searchResult.property.year_built}</p>
                      </div>
                    )}
                    {searchResult.property.market_value && (
                      <div>
                        <p className="text-sm text-muted-foreground">Market Value</p>
                        <p className="font-semibold">
                          ${searchResult.property.market_value.toLocaleString()}
                        </p>
                      </div>
                    )}
                    {searchResult.property.building_code_description && (
                      <div>
                        <p className="text-sm text-muted-foreground">Building Type</p>
                        <p className="font-semibold">{searchResult.property.building_code_description}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Certifications */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Life Safety Certifications
                  <Badge variant="secondary" className="ml-2">
                    {searchResult.certifications.length} found
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Current and historical certifications for this property
                </CardDescription>
              </CardHeader>
              <CardContent>
                {searchResult.certifications.length === 0 ? (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>No certifications found</AlertTitle>
                    <AlertDescription>
                      No life safety certifications were found for this property in the public database.
                      This may mean the property does not require certifications, or records are not yet available.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-4">
                    {searchResult.certifications.map((cert, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold text-lg">
                              {cert.certification_type || 'Certification'}
                            </h4>
                            {cert.system_type && (
                              <p className="text-sm text-muted-foreground">{cert.system_type}</p>
                            )}
                          </div>
                          {cert.certification_status && (
                            <Badge variant={getStatusColor(cert.certification_status)}>
                              {cert.certification_status}
                            </Badge>
                          )}
                        </div>

                        <Separator className="my-3" />

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {cert.certification_number && (
                            <div>
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                Cert. Number
                              </p>
                              <p className="font-medium">{cert.certification_number}</p>
                            </div>
                          )}
                          {cert.certification_date && (
                            <div>
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <CheckCircle className="h-3 w-3" />
                                Issued
                              </p>
                              <p className="font-medium">{formatDate(cert.certification_date)}</p>
                            </div>
                          )}
                          {cert.expiration_date && (
                            <div>
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                Expires
                              </p>
                              <p className="font-medium">{formatDate(cert.expiration_date)}</p>
                            </div>
                          )}
                          {cert.inspector_company && (
                            <div>
                              <p className="text-sm text-muted-foreground">Inspector</p>
                              <p className="font-medium">{cert.inspector_company}</p>
                            </div>
                          )}
                          {cert.last_inspection_date && (
                            <div>
                              <p className="text-sm text-muted-foreground">Last Inspection</p>
                              <p className="font-medium">{formatDate(cert.last_inspection_date)}</p>
                            </div>
                          )}
                          {cert.next_inspection_due && (
                            <div>
                              <p className="text-sm text-muted-foreground">Next Due</p>
                              <p className="font-medium">{formatDate(cert.next_inspection_due)}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Information Section */}
        <Card>
          <CardHeader>
            <CardTitle>About Life Safety Certifications</CardTitle>
            <CardDescription>
              Philadelphia requires periodic inspections for certain building types
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {requirements.map((req, index) => (
                <div key={index} className="flex gap-4">
                  <div className="flex-shrink-0 mt-1">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <CheckCircle className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold">{req.type}</h4>
                    <p className="text-sm text-muted-foreground">{req.description}</p>
                    <Badge variant="outline" className="mt-1">
                      {req.frequency}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            <Separator className="my-6" />

            <div className="text-sm text-muted-foreground">
              <p className="mb-2">
                <strong>Data Source:</strong> Philadelphia Open Data Portal (OpenDataPhilly)
              </p>
              <p>
                The Department of Licenses and Inspections collects and maintains certification records.
                Data is updated regularly but may not reflect the most recent submissions.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CertificationTracker;
