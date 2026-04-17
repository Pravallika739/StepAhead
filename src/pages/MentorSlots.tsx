import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthGuard } from "@/components/AuthGuard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Trash2, Clock } from "lucide-react";

const MentorSlots = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  const [mentorProfile, setMentorProfile] = useState<any>(null);
  const [existingSlots, setExistingSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const timeOptions = [
    "09:00", "10:00", "11:00", "12:00", "13:00", "14:00",
    "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"
  ];

  useEffect(() => {
    loadMentorProfile();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      loadExistingSlots();
    }
  }, [selectedDate]);

  const loadMentorProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("mentor_profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      setMentorProfile(data);
    } catch (error) {
      console.error("Error loading mentor profile:", error);
    }
  };

  const loadExistingSlots = async () => {
    if (!mentorProfile || !selectedDate) return;

    const startOfDay = new Date(selectedDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(selectedDate);
    endOfDay.setHours(23, 59, 59, 999);

    const { data } = await supabase
      .from("time_slots")
      .select("*")
      .eq("mentor_id", mentorProfile.id)
      .gte("start_time", startOfDay.toISOString())
      .lte("start_time", endOfDay.toISOString());

    if (data) setExistingSlots(data);
  };

  const toggleTime = (time: string) => {
    setSelectedTimes((prev) =>
      prev.includes(time) ? prev.filter((t) => t !== time) : [...prev, time]
    );
  };

  const handleAddSlots = async () => {
    if (!selectedDate || selectedTimes.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select at least one time slot",
      });
      return;
    }

    setLoading(true);

    try {
      const slotsToInsert = selectedTimes.map((time) => {
        const [hours, minutes] = time.split(":").map(Number);
        const startTime = new Date(selectedDate);
        startTime.setHours(hours, minutes, 0, 0);

        const endTime = new Date(startTime);
        endTime.setHours(hours + 1, minutes, 0, 0);

        return {
          mentor_id: mentorProfile.id,
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          is_available: true,
        };
      });

      const { error } = await supabase.from("time_slots").insert(slotsToInsert);

      if (error) throw error;

      toast({
        title: "Slots added!",
        description: `${selectedTimes.length} time slot(s) added successfully`,
      });

      setSelectedTimes([]);
      loadExistingSlots();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    try {
      const { error } = await supabase.from("time_slots").delete().eq("id", slotId);

      if (error) throw error;

      toast({
        title: "Slot deleted",
        description: "Time slot removed successfully",
      });

      loadExistingSlots();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const isTimeBooked = (time: string) => {
    return existingSlots.some((slot) => {
      const slotTime = new Date(slot.start_time);
      const hours = slotTime.getHours().toString().padStart(2, "0");
      const minutes = slotTime.getMinutes().toString().padStart(2, "0");
      return `${hours}:${minutes}` === time;
    });
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Calendar */}
            <Card>
              <CardHeader>
                <CardTitle>Select Date</CardTitle>
                <CardDescription>Choose a date to manage time slots</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                  className="rounded-md border"
                />
              </CardContent>
            </Card>

            {/* Time Slots */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  Add Time Slots
                </CardTitle>
                <CardDescription>
                  {selectedDate ? selectedDate.toLocaleDateString() : "Select a date"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto">
                  {timeOptions.map((time) => {
                    const isBooked = isTimeBooked(time);
                    return (
                      <Button
                        key={time}
                        variant={selectedTimes.includes(time) ? "default" : "outline"}
                        size="sm"
                        onClick={() => !isBooked && toggleTime(time)}
                        disabled={isBooked}
                        className="text-xs"
                      >
                        {time}
                        {isBooked && " ✓"}
                      </Button>
                    );
                  })}
                </div>

                <Button
                  className="w-full"
                  onClick={handleAddSlots}
                  disabled={loading || selectedTimes.length === 0}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add {selectedTimes.length} Slot(s)
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Existing Slots */}
          {existingSlots.length > 0 && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>
                  Existing Slots for {selectedDate?.toLocaleDateString()}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2 md:grid-cols-4">
                  {existingSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between p-2 border rounded-lg"
                    >
                      <span className="text-sm">
                        {new Date(slot.start_time).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {slot.is_available && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => handleDeleteSlot(slot.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                      {!slot.is_available && (
                        <span className="text-xs text-muted-foreground">Booked</span>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AuthGuard>
  );
};

export default MentorSlots;
