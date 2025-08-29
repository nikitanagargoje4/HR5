import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, isToday, parseISO } from "date-fns";
import { AppLayout } from "@/components/layout/app-layout";
import { useAuth } from "@/hooks/use-auth";
import { CheckButton } from "@/components/attendance/check-button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/ui/data-table";
import { 
  Clock, Calendar as CalendarIcon, CheckCircle2, XCircle 
} from "lucide-react";
import { Attendance, User } from "@shared/schema";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";

export default function AttendancePage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    // Initialize with today's date at midnight
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  });
  
  // Fetch today's attendance for current user
  const { data: myAttendance = [] } = useQuery<Attendance[]>({
    queryKey: ["/api/attendance", { userId: user?.id }],
    enabled: !!user,
  });
  
  // Fetch all attendance records for the selected date (for admins/HR)
  const { data: dateAttendance = [], isLoading: isLoadingDateAttendance } = useQuery<Attendance[]>({
    queryKey: ["/api/attendance", { date: format(selectedDate, 'yyyy-MM-dd') }],
    enabled: !!user && (user.role === 'admin' || user.role === 'hr' || user.role === 'manager'),
    refetchOnWindowFocus: false,
    staleTime: 0, // Always fetch fresh data
  });
  
  // Fetch all employees
  const { data: employees = [] } = useQuery<User[]>({
    queryKey: ["/api/employees"],
    enabled: !!user && (user.role === 'admin' || user.role === 'hr' || user.role === 'manager'),
  });
  
  // Check if user has checked in today
  const todayRecord = myAttendance.find(record => 
    (record.date && isToday(new Date(record.date))) || 
    (record.checkInTime && isToday(new Date(record.checkInTime)))
  );
  
  // Get employee names for admin view
  const getEmployeeName = (userId: number) => {
    const employee = employees.find(emp => emp.id === userId);
    return employee ? `${employee.firstName} ${employee.lastName}` : `Employee #${userId}`;
  };
  
  // Define table columns for personal attendance
  const personalColumns: ColumnDef<Attendance>[] = [
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => row.original.date ? format(new Date(row.original.date), 'MMM dd, yyyy') : 'N/A',
    },
    {
      accessorKey: "checkInTime",
      header: "Check In",
      cell: ({ row }) => row.original.checkInTime ? format(new Date(row.original.checkInTime), 'hh:mm a') : 'N/A',
    },
    {
      accessorKey: "checkOutTime",
      header: "Check Out",
      cell: ({ row }) => row.original.checkOutTime ? format(new Date(row.original.checkOutTime), 'hh:mm a') : 'N/A',
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'present' ? 'default' : 'destructive'} className="capitalize">
          {row.original.status}
        </Badge>
      ),
    },
  ];
  
  // Define table columns for admin attendance view
  const adminColumns: ColumnDef<Attendance>[] = [
    {
      accessorKey: "employee",
      header: "Employee",
      cell: ({ row }) => getEmployeeName(row.original.userId),
    },
    {
      accessorKey: "checkInTime",
      header: "Check In",
      cell: ({ row }) => row.original.checkInTime ? format(new Date(row.original.checkInTime), 'hh:mm a') : 'N/A',
    },
    {
      accessorKey: "checkOutTime",
      header: "Check Out",
      cell: ({ row }) => row.original.checkOutTime ? format(new Date(row.original.checkOutTime), 'hh:mm a') : 'N/A',
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'present' ? 'default' : 'destructive'} className="capitalize">
          {row.original.status}
        </Badge>
      ),
    },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-semibold text-slate-900">Attendance</h1>
          {/* Only show check in/out buttons if user is an employee */}
          {user && <CheckButton currentAttendance={todayRecord} />}
        </div>
        
        <Tabs defaultValue="my-attendance">
          <TabsList>
            <TabsTrigger value="my-attendance">My Attendance</TabsTrigger>
            {user && (user.role === 'admin' || user.role === 'hr' || user.role === 'manager') && (
              <TabsTrigger value="all-attendance">All Attendance</TabsTrigger>
            )}
          </TabsList>
          
          {/* My Attendance Tab */}
          <TabsContent value="my-attendance">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Today's status card */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-medium">Today's Status</CardTitle>
                  <CardDescription>{format(new Date(), 'EEEE, MMMM dd, yyyy')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center text-slate-600">
                        <Clock className="mr-2 h-4 w-4" />
                        <span>Check In:</span>
                      </div>
                      <div className="font-medium">
                        {todayRecord?.checkInTime 
                          ? format(new Date(todayRecord.checkInTime), 'hh:mm a') 
                          : 'Not checked in'}
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center text-slate-600">
                        <Clock className="mr-2 h-4 w-4" />
                        <span>Check Out:</span>
                      </div>
                      <div className="font-medium">
                        {todayRecord?.checkOutTime 
                          ? format(new Date(todayRecord.checkOutTime), 'hh:mm a') 
                          : 'Not checked out'}
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center text-slate-600">
                        {todayRecord?.status === 'present' 
                          ? <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" /> 
                          : <XCircle className="mr-2 h-4 w-4 text-red-500" />}
                        <span>Status:</span>
                      </div>
                      <Badge variant={todayRecord?.status === 'present' ? 'default' : 'destructive'} className="capitalize">
                        {todayRecord?.status || 'Not Recorded'}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Calendar card */}
              <Card className="md:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-medium">Attendance Calendar</CardTitle>
                  <CardDescription>View your attendance history</CardDescription>
                </CardHeader>
                <CardContent>
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    className="w-full"
                    disabled={(date) => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const compareDate = new Date(date);
                      compareDate.setHours(0, 0, 0, 0);
                      return compareDate.getTime() !== today.getTime();
                    }}
                  />
                </CardContent>
              </Card>
              
              {/* Attendance history table */}
              <Card className="md:col-span-3">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-medium">Attendance History</CardTitle>
                  <CardDescription>Your past attendance records</CardDescription>
                </CardHeader>
                <CardContent>
                  <DataTable
                    columns={personalColumns}
                    data={myAttendance.sort((a, b) => {
                      const dateA = a.date ? new Date(a.date).getTime() : 0;
                      const dateB = b.date ? new Date(b.date).getTime() : 0;
                      return dateB - dateA;
                    })}
                  />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* All Attendance Tab (Admin/HR view) */}
          {user && (user.role === 'admin' || user.role === 'hr' || user.role === 'manager') && (
            <TabsContent value="all-attendance">
              <div className="space-y-6">
                {/* Date selection and summary row */}
                <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                  {/* Date selection card */}
                  <Card className="xl:col-span-2">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg font-medium">Select Date</CardTitle>
                      <CardDescription>View attendance for a specific date</CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) => date && setSelectedDate(date)}
                        className="w-fit mx-auto"
                        disabled={(date) => {
                          // Allow selection of any date in the past or today, but not future dates
                          const today = new Date();
                          today.setHours(23, 59, 59, 999); // End of today
                          return date > today;
                        }}
                      />
                    </CardContent>
                  </Card>
                  
                  {/* Attendance summary cards */}
                  <div className="xl:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <div className="flex items-center space-x-2">
                          <div className="p-2 rounded-full bg-green-100 text-green-600">
                            <CheckCircle2 className="h-5 w-5" />
                          </div>
                          <CardTitle className="text-lg font-medium">Present</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold">
                          {dateAttendance.filter(a => a.status === 'present').length}
                        </div>
                        <p className="text-sm text-slate-500">of {employees.length} employees</p>
                      </CardContent>
                    </Card>
                  
                    <Card>
                      <CardHeader className="pb-2">
                        <div className="flex items-center space-x-2">
                          <div className="p-2 rounded-full bg-red-100 text-red-600">
                            <XCircle className="h-5 w-5" />
                          </div>
                          <CardTitle className="text-lg font-medium">Absent</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold">
                          {employees.length - dateAttendance.filter(a => a.status === 'present').length}
                        </div>
                        <p className="text-sm text-slate-500">of {employees.length} employees</p>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="pb-2">
                        <div className="flex items-center space-x-2">
                          <div className="p-2 rounded-full bg-amber-100 text-amber-600">
                            <CalendarIcon className="h-5 w-5" />
                          </div>
                          <CardTitle className="text-lg font-medium">On Leave</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold">
                          {/* In a real app, you would calculate employees on approved leave */}
                          0
                        </div>
                        <p className="text-sm text-slate-500">of {employees.length} employees</p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
                
                
                {/* Attendance records table */}
                <Card className="w-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg font-medium">
                      Attendance Records for {format(selectedDate, 'MMMM dd, yyyy')}
                    </CardTitle>
                    <CardDescription>
                      All employee attendance records for the selected date
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingDateAttendance ? (
                      <div className="flex justify-center items-center py-8">
                        <div className="text-slate-600">Loading attendance records...</div>
                      </div>
                    ) : dateAttendance.length > 0 ? (
                      <DataTable
                        columns={adminColumns}
                        data={dateAttendance}
                        searchColumn="employee"
                        searchPlaceholder="Search employees..."
                      />
                    ) : (
                      <div className="flex justify-center items-center py-8">
                        <div className="text-slate-600">
                          No attendance records found for {format(selectedDate, 'MMMM dd, yyyy')}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </AppLayout>
  );
}
