import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthGuard } from "@/components/AuthGuard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star, IndianRupee, Clock, Award, ArrowLeft, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const MentorProfile = () => {
  const { mentorId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [mentor, setMentor] = useState<any>(null);
  const [timeSlots, setTimeSlots] = useState<any[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    loadMentorData();
  }, [mentorId]);

  const loadMentorData = async () => {
    try {
      const { data: mentorData } = await supabase
        .from("mentor_profiles")
        .select(`
          *,
          profiles!mentor_profiles_user_id_fkey(full_name, avatar_url),
          mentor_skills(
            *,
            skills(name, icon)
          ),
          certifications(*)
        `)
        .eq("id", mentorId)
        .single();

      if (mentorData) {
        setMentor(mentorData);
        loadTimeSlots(mentorData.id);
      }
    } catch (error) {
      console.error("Error loading mentor:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadTimeSlots = async (mentorProfileId: string) => {
    const { data } = await supabase
      .from("time_slots")
      .select("*")
      .eq("mentor_id", mentorProfileId)
      .eq("is_available", true)
      .gte("start_time", new Date().toISOString())
      .order("start_time");

    if (data) setTimeSlots(data);
  };

  const handleBookSession = async () => {
    if (!selectedSlot) return;
    
    setBooking(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please log in to book a session");

      // Generate a unique Jitsi Meet link
      const meetingId = `mentor-session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const meetingLink = `https://meet.jit.si/${meetingId}`;

      const { data: bookingData, error } = await supabase.from("bookings").insert({
        mentor_id: mentor.id,
        junior_id: user.id,
        time_slot_id: selectedSlot.id,
        amount: mentor.hourly_rate,
        notes,
        status: "confirmed",
        meeting_link: meetingLink,
      }).select().single();

      if (error) throw error;

      // Mark slot as unavailable
      await supabase
        .from("time_slots")
        .update({ is_available: false })
        .eq("id", selectedSlot.id);

      toast({
        title: "Session booked!",
        description: (
          <div className="space-y-2">
            <p>Your session has been confirmed.</p>
            <a 
              href={bookingData.meeting_link} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-primary underline block"
            >
              Join Video Meeting
            </a>
          </div>
        ),
      });

      setIsBookingOpen(false);
      navigate("/dashboard");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Booking failed",
        description: error.message,
      });
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!mentor) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Mentor not found</p>
      </div>
    );
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-5xl">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Main Profile */}
            <div className="md:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-3xl">{mentor.profiles?.full_name}</CardTitle>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="flex items-center gap-1">
                          <Star className="w-5 h-5 text-secondary fill-secondary" />
                          <span className="text-lg font-semibold">{mentor.rating || "New"}</span>
                        </div>
                        <span className="text-muted-foreground">
                          • {mentor.total_sessions} sessions completed
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-primary">₹{mentor.hourly_rate}</div>
                      <div className="text-sm text-muted-foreground">/hour</div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h3 className="font-semibold mb-2">About</h3>
                    <p className="text-muted-foreground">
                      {mentor.bio || "This mentor hasn't added a bio yet."}
                    </p>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-3">Skills & Expertise</h3>
                    <div className="flex flex-wrap gap-2">
                      {mentor.mentor_skills?.map((ms: any) => (
                        <Badge key={ms.skill_id} variant="secondary" className="text-sm">
                          {ms.skills?.icon} {ms.skills?.name}
                          <span className="ml-2 text-xs opacity-70">
                            • {ms.proficiency_level}
                          </span>
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {mentor.certifications?.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Award className="w-5 h-5 text-primary" />
                        Certifications
                      </h3>
                      <div className="space-y-2">
                        {mentor.certifications.map((cert: any) => (
                          <Card key={cert.id} className="p-3">
                            <div className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-primary" />
                              <div className="flex-1">
                                <p className="font-medium">{cert.title}</p>
                                {cert.issued_by && (
                                  <p className="text-sm text-muted-foreground">{cert.issued_by}</p>
                                )}
                              </div>
                              {cert.issued_date && (
                                <span className="text-xs text-muted-foreground">
                                  {new Date(cert.issued_date).getFullYear()}
                                </span>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Booking Sidebar */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" />
                    Available Slots
                  </CardTitle>
                  <CardDescription>Select a time to book your session</CardDescription>
                </CardHeader>
                <CardContent>
                  {timeSlots.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No available slots at the moment. Check back later!
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {timeSlots.slice(0, 10).map((slot) => (
                        <Button
                          key={slot.id}
                          variant={selectedSlot?.id === slot.id ? "default" : "outline"}
                          className="w-full justify-start"
                          onClick={() => setSelectedSlot(slot)}
                        >
                          <div className="text-left">
                            <div className="font-medium">
                              {new Date(slot.start_time).toLocaleDateString()}
                            </div>
                            <div className="text-xs opacity-80">
                              {new Date(slot.start_time).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          </div>
                        </Button>
                      ))}
                      
                      <Button
                        className="w-full mt-4"
                        disabled={!selectedSlot}
                        onClick={() => setIsBookingOpen(true)}
                      >
                        Book Session
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Booking Dialog */}
        <Dialog open={isBookingOpen} onOpenChange={setIsBookingOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Booking</DialogTitle>
              <DialogDescription>
                You're about to book a session with {mentor.profiles?.full_name}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Date & Time</span>
                  <span className="font-medium">
                    {selectedSlot && new Date(selectedSlot.start_time).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Duration</span>
                  <span className="font-medium">1 hour</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Amount</span>
                  <span className="font-bold text-primary">₹{mentor.hourly_rate}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Any specific topics you'd like to discuss?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsBookingOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleBookSession} disabled={booking}>
                {booking ? "Booking..." : "Confirm & Pay"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  );
};

export default MentorProfile;
