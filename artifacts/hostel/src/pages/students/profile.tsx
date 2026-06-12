import { useGetStudent } from "@workspace/api-client-react";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function StudentProfile() {
  const params = useParams();
  const id = Number(params.id);
  
  const { data: student, isLoading } = useGetStudent(id, {
    query: { enabled: !!id }
  });

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Student Profile</h1>
          <p className="text-muted-foreground mt-1">Detailed student information.</p>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : student ? (
        <Card className="shadow-sm border-border/50">
          <CardHeader>
            <CardTitle className="text-xl flex items-center justify-between">
              <span>{student.name}</span>
              <Badge variant={student.status === 'active' ? 'default' : 'secondary'}>{student.status}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Roll Number:</span>
              <p className="font-medium">{student.rollNumber}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Course & Year:</span>
              <p className="font-medium">{student.course} ({student.year})</p>
            </div>
            <div>
              <span className="text-muted-foreground">Room:</span>
              <p className="font-medium">{student.roomNumber || "Unassigned"}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Email:</span>
              <p className="font-medium">{student.email}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Phone:</span>
              <p className="font-medium">{student.phone}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Join Date:</span>
              <p className="font-medium">{new Date(student.joinDate).toLocaleDateString()}</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="p-8 text-center text-muted-foreground bg-card border rounded-md">
          Student not found.
        </div>
      )}
    </div>
  );
}
