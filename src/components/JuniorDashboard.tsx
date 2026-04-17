import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Star, IndianRupee, Clock, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

const JuniorDashboard = ({ profile }: { profile: any }) => {
  const [skills, setSkills] = useState<any[]>([]);
  const [mentors, setMentors] = useState<any[]>([]);
  const [selectedSkill, setSelectedSkill] = useState<string>("all");
  const [bookings, setBookings] = useState<any[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadSkills();
    loadMentors();
    loadBookings();
  }, []);

  useEffect(() => {
    loadMentors();
  }, [selectedSkill]);

  const loadSkills = async () => {
    const { data } = await supabase.from("skills").select("*").order("name");
    if (data) setSkills(data);
  };

  const loadMentors = async () => {
    let query = supabase
      .from("mentor_profiles")
      .select(`
        *,
        profiles!mentor_profiles_user_id_fkey(full_name, avatar_url),
        mentor_skills(
          skill_id,
          proficiency_level,
          skills(name, icon)
        )
      `)
      .eq("is_verified", true);

    if (selectedSkill !== "all") {
      query = query.contains("mentor_skills.skill_id", [selectedSkill]);
    }

    const { data } = await query;
    if (data) setMentors(data);
  };

  const loadBookings = async () => {
    const { data } = await supabase
      .from("bookings")
      .select(`
        *,
        mentor_profiles(*, profiles(full_name)),
        time_slots(start_time, end_time)
      `)
      .eq("junior_id", profile.id)
      .order("created_at", { ascending: false });

    if (data) setBookings(data);
  };

  return (
    <div className="space-y-8">
      {/* My Bookings */}
      <section>
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <Calendar className="w-6 h-6 text-primary" />
          My Sessions
        </h2>
        {bookings.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No sessions booked yet. Find a mentor below!
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {bookings.map((booking) => (
              <Card key={booking.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">
                        {booking.mentor_profiles?.profiles?.full_name}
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
                    <Clock className="w-4 h-4 ml-4" />
                    <span>1 hour</span>
                  </div>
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

      {/* Find Mentors */}
      <section>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" />
            Find Mentors
          </h2>
          <Select value={selectedSkill} onValueChange={setSelectedSkill}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by skill" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Skills</SelectItem>
              {skills.map((skill) => (
                <SelectItem key={skill.id} value={skill.id}>
                  {skill.icon} {skill.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {mentors.map((mentor) => (
            <Card key={mentor.id} className="hover:shadow-medium transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">
                      {mentor.profiles?.full_name}
                    </CardTitle>
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="w-4 h-4 text-secondary fill-secondary" />
                      <span className="text-sm font-medium">{mentor.rating || "New"}</span>
                      <span className="text-xs text-muted-foreground ml-1">
                        ({mentor.total_sessions} sessions)
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-primary">₹{mentor.hourly_rate}</div>
                    <div className="text-xs text-muted-foreground">/hour</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {mentor.bio || "Experienced mentor ready to help you grow."}
                </p>
                
                <div className="flex flex-wrap gap-2">
                  {mentor.mentor_skills?.slice(0, 3).map((ms: any) => (
                    <Badge key={ms.skill_id} variant="secondary" className="text-xs">
                      {ms.skills?.icon} {ms.skills?.name}
                    </Badge>
                  ))}
                  {mentor.mentor_skills?.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{mentor.mentor_skills.length - 3}
                    </Badge>
                  )}
                </div>

                <Button 
                  className="w-full" 
                  onClick={() => navigate(`/mentor/${mentor.id}`)}
                >
                  View Profile & Book
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {mentors.length === 0 && (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No mentors found for this skill. Try selecting a different skill!
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
};

export default JuniorDashboard;
