import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Plus, CheckCircle2, Clock, IndianRupee } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

const MentorDashboard = ({ profile }: { profile: any }) => {
  const [mentorProfile, setMentorProfile] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [timeSlots, setTimeSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadMentorProfile();
  }, []);

  const loadMentorProfile = async () => {
    try {
      const { data: mentorData } = await supabase
        .from("mentor_profiles")
        .select(`
          *,
          mentor_skills(*, skills(*)),
          certifications(*)
        `)
        .eq("user_id", profile.id)
        .single();

      setMentorProfile(mentorData);

      if (mentorData) {
        loadBookings(mentorData.id);
        loadTimeSlots(mentorData.id);
      }
    } catch (error) {
      console.error("Error loading mentor profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadBookings = async (mentorId: string) => {
    const { data } = await supabase
      .from("bookings")
      .select(`
        *,
        profiles!bookings_junior_id_fkey(full_name),
        time_slots(start_time, end_time)
      `)
      .eq("mentor_id", mentorId)
      .order("created_at", { ascending: false });

    if (data) setBookings(data);
  };

  const loadTimeSlots = async (mentorId: string) => {
    const { data } = await supabase
      .from("time_slots")
      .select("*")
      .eq("mentor_id", mentorId)
      .eq("is_available", true)
      .gte("start_time", new Date().toISOString())
      .order("start_time");

    if (data) setTimeSlots(data);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!mentorProfile) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Complete Your Mentor Profile</CardTitle>
          <CardDescription>
            You need to set up your mentor profile before you can start accepting sessions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => navigate("/mentor/setup")}>
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Setup Mentor Profile
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!mentorProfile.is_verified) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Profile Under Review</CardTitle>
          <CardDescription>
            Your mentor profile is being reviewed. You'll be notified once it's approved!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="w-5 h-5" />
            <span>Verification typically takes 24-48 hours</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Sessions</CardDescription>
            <CardTitle className="text-3xl">{mentorProfile.total_sessions}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Rating</CardDescription>
            <CardTitle className="text-3xl">
              {mentorProfile.rating || "—"} <span className="text-xl text-muted-foreground">/5.0</span>
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Hourly Rate</CardDescription>
            <CardTitle className="text-3xl">₹{mentorProfile.hourly_rate}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Upcoming Bookings */}
      <section>
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <Calendar className="w-6 h-6 text-primary" />
          Upcoming Sessions
        </h2>
        {bookings.filter(b => b.status !== "completed" && b.status !== "cancelled").length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No upcoming sessions yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {bookings
              .filter(b => b.status !== "completed" && b.status !== "cancelled")
              .map((booking) => (
                <Card key={booking.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">
                          {booking.profiles?.full_name}
                        </CardTitle>
                        <CardDescription>
                          {new Date(booking.time_slots?.start_time).toLocaleString()}
                        </CardDescription>
                      </div>
                      <Badge variant={booking.status === "confirmed" ? "default" : "secondary"}>
                        {booking.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <IndianRupee className="w-4 h-4" />
                      <span>₹{booking.amount}</span>
                    </div>
                    {booking.notes && (
                      <p className="text-sm text-muted-foreground mt-2">{booking.notes}</p>
                    )}
                    {booking.meeting_link && (
                      <a
                        href={booking.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline text-sm mt-2 inline-block"
                      >
                        Join Video Meeting
                      </a>
                    )}
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </section>

      {/* Available Time Slots */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Clock className="w-6 h-6 text-primary" />
            Available Time Slots
          </h2>
          <Button onClick={() => navigate("/mentor/slots")}>
            <Plus className="w-4 h-4 mr-2" />
            Add Slots
          </Button>
        </div>
        {timeSlots.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No available time slots. Add some to start accepting bookings!
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-4">
            {timeSlots.slice(0, 8).map((slot) => (
              <Card key={slot.id} className="p-4">
                <p className="text-sm font-medium">
                  {new Date(slot.start_time).toLocaleDateString()}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(slot.start_time).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default MentorDashboard;
