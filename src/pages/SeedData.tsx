import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Database } from "lucide-react";

export default function SeedData() {
  const [loading, setLoading] = useState(false);
  const [credentials, setCredentials] = useState<any[]>([]);
  const { toast } = useToast();

  const seedData = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/seed-test-data`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await response.json();
      console.log('Seed response:', data);

      if (data.success) {
        setCredentials(data.credentials);
        toast({
          title: "Success!",
          description: "Test data has been seeded successfully.",
        });
      } else {
        console.error('Seed error:', data);
        throw new Error(data.error || 'Failed to seed data');
      }
    } catch (error: any) {
      console.error('Caught error:', error);
      toast({
        title: "Error",
        description: error.message || 'Failed to seed data',
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-6 w-6" />
            Seed Test Data
          </CardTitle>
          <CardDescription>
            Create test mentor and junior accounts with sample data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={seedData} disabled={loading} size="lg">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Seed Database
          </Button>

          {credentials.length > 0 && (
            <div className="mt-6 space-y-4">
              <h3 className="text-lg font-semibold">Test Account Credentials</h3>
              
              <div className="space-y-2">
                <h4 className="font-medium text-primary">Mentor Accounts:</h4>
                {credentials.filter(c => c.type === 'mentor').map((cred, idx) => (
                  <Card key={idx} className="p-4">
                    <p className="font-medium">{cred.name}</p>
                    <p className="text-sm text-muted-foreground">Email: {cred.email}</p>
                    <p className="text-sm text-muted-foreground">Password: {cred.password}</p>
                  </Card>
                ))}
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-primary">Junior Accounts:</h4>
                {credentials.filter(c => c.type === 'junior').map((cred, idx) => (
                  <Card key={idx} className="p-4">
                    <p className="font-medium">{cred.name}</p>
                    <p className="text-sm text-muted-foreground">Email: {cred.email}</p>
                    <p className="text-sm text-muted-foreground">Password: {cred.password}</p>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
