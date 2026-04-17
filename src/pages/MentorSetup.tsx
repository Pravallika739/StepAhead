import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthGuard } from "@/components/AuthGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Upload, Award, Check } from "lucide-react";

const MentorSetup = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [skills, setSkills] = useState<any[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    bio: "",
    hourlyRate: 200,
    certTitle: "",
    certFile: null as File | null,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      setProfile(profileData);

      const { data: skillsData } = await supabase
        .from("skills")
        .select("*")
        .order("category", { ascending: true });

      if (skillsData) setSkills(skillsData);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, certFile: e.target.files[0] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedSkills.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select at least one skill",
      });
      return;
    }

    if (!formData.certFile) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please upload at least one certification",
      });
      return;
    }

    setLoading(true);

    try {
      // Upload certification file
      const fileExt = formData.certFile.name.split(".").pop();
      const fileName = `${profile.id}-${Date.now()}.${fileExt}`;
      
      const { error: uploadError, data: uploadData } = await supabase.storage
        .from("certifications")
        .upload(fileName, formData.certFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("certifications")
        .getPublicUrl(fileName);

      // Create mentor profile
      const { data: mentorProfile, error: mentorError } = await supabase
        .from("mentor_profiles")
        .insert({
          user_id: profile.id,
          bio: formData.bio,
          hourly_rate: formData.hourlyRate,
          is_verified: false, // Will be verified by admin
        })
        .select()
        .single();

      if (mentorError) throw mentorError;

      // Add certification
      await supabase.from("certifications").insert({
        mentor_id: mentorProfile.id,
        title: formData.certTitle,
        file_url: publicUrl,
      });

      // Add skills
      const skillsToInsert = selectedSkills.map((skillId) => ({
        mentor_id: mentorProfile.id,
        skill_id: skillId,
        proficiency_level: "intermediate" as const,
      }));

      await supabase.from("mentor_skills").insert(skillsToInsert);

      toast({
        title: "Profile submitted!",
        description: "Your mentor profile is under review. You'll be notified once approved.",
      });

      navigate("/dashboard");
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

  const toggleSkill = (skillId: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Complete Mentor Profile</CardTitle>
              <CardDescription>
                Set up your profile to start mentoring juniors
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Bio */}
                <div className="space-y-2">
                  <Label htmlFor="bio">Bio *</Label>
                  <Textarea
                    id="bio"
                    placeholder="Tell juniors about yourself, your experience, and how you can help them..."
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    required
                    rows={5}
                  />
                </div>

                {/* Hourly Rate */}
                <div className="space-y-2">
                  <Label htmlFor="rate">Hourly Rate (₹) *</Label>
                  <Input
                    id="rate"
                    type="number"
                    min="100"
                    max="400"
                    value={formData.hourlyRate}
                    onChange={(e) =>
                      setFormData({ ...formData, hourlyRate: parseInt(e.target.value) })
                    }
                    required
                  />
                  <p className="text-sm text-muted-foreground">
                    Must be between ₹100 and ₹400 per hour
                  </p>
                </div>

                {/* Skills */}
                <div className="space-y-3">
                  <Label>Skills * (Select at least one)</Label>
                  <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto p-2 border rounded-lg">
                    {skills.map((skill) => (
                      <div key={skill.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={skill.id}
                          checked={selectedSkills.includes(skill.id)}
                          onCheckedChange={() => toggleSkill(skill.id)}
                        />
                        <label
                          htmlFor={skill.id}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                          {skill.icon} {skill.name}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Certification */}
                <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2 text-primary">
                    <Award className="w-5 h-5" />
                    <h3 className="font-semibold">Upload Certification *</h3>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="cert-title">Certification Title</Label>
                    <Input
                      id="cert-title"
                      placeholder="e.g., Web Development Bootcamp Certificate"
                      value={formData.certTitle}
                      onChange={(e) => setFormData({ ...formData, certTitle: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cert-file">Certification File (PDF, Image)</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="cert-file"
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleFileChange}
                        required
                        className="cursor-pointer"
                      />
                      {formData.certFile && (
                        <Check className="w-5 h-5 text-green-600" />
                      )}
                    </div>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Submitting..." : "Submit for Review"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </AuthGuard>
  );
};

export default MentorSetup;
