import { useListVisitors } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function VisitorsList() {
  const { data: visitors, isLoading } = useListVisitors();

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Visitors Log</h1>
          <p className="text-muted-foreground mt-1">Manage guest entry and exits.</p>
        </div>
        <Button>
          <Plus className="mr-2 size-4" /> Register Visitor
        </Button>
      </div>

      <div className="rounded-md border border-border/50 overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Visitor Name</TableHead>
              <TableHead>Student</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">Loading...</TableCell>
              </TableRow>
            ) : visitors && visitors.length > 0 ? (
              visitors.map((visitor) => (
                <TableRow key={visitor.id}>
                  <TableCell>{new Date(visitor.visitDate).toLocaleDateString()}</TableCell>
                  <TableCell className="font-medium">{visitor.name}</TableCell>
                  <TableCell>{visitor.studentName}</TableCell>
                  <TableCell>{visitor.purpose}</TableCell>
                  <TableCell>
                    <Badge variant={visitor.status === 'checked_in' ? 'default' : 'secondary'}>
                      {visitor.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No visitor records found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
