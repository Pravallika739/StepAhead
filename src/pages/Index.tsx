import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GraduationCap, Users, Target, TrendingUp, Clock, Star } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        navigate("/dashboard");
      }
    });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-5xl mx-auto text-center space-y-8">
          <div className="mx-auto w-20 h-20 bg-gradient-hero rounded-3xl flex items-center justify-center shadow-strong animate-in fade-in slide-in-from-bottom-4 duration-700">
            <GraduationCap className="w-10 h-10 text-primary-foreground" />
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-hero bg-clip-text text-transparent animate-in fade-in slide-in-from-bottom-5 duration-700 delay-100">
            Step Ahead
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-6 duration-700 delay-200">
            Connect with senior mentors and accelerate your skills and career path
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4 animate-in fade-in slide-in-from-bottom-7 duration-700 delay-300">
            <Button size="lg" onClick={() => navigate("/auth")} className="text-lg px-8 shadow-medium">
              Get Started
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/auth")} className="text-lg px-8">
              Sign In
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto mt-24">
          <div className="p-8 rounded-2xl bg-card border shadow-soft hover:shadow-medium transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
              <GraduationCap className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-2xl font-bold mb-3">For Juniors</h3>
            <ul className="space-y-3 text-muted-foreground">
              <li className="flex items-start gap-2">
                <Target className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                <span>Find mentors by skill and expertise</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                <span>Book convenient time slots</span>
              </li>
              <li className="flex items-start gap-2">
                <TrendingUp className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                <span>Accelerate your career growth</span>
              </li>
            </ul>
          </div>

          <div className="p-8 rounded-2xl bg-card border shadow-soft hover:shadow-medium transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-secondary" />
            </div>
            <h3 className="text-2xl font-bold mb-3">For Mentors</h3>
            <ul className="space-y-3 text-muted-foreground">
              <li className="flex items-start gap-2">
                <Star className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <span>Share your expertise and experience</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <span>Manage your availability easily</span>
              </li>
              <li className="flex items-start gap-2">
                <TrendingUp className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <span>Earn ₹100-400/hour while helping others</span>
              </li>
            </ul>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-24 text-center max-w-3xl mx-auto">
          <div className="p-12 rounded-3xl bg-gradient-hero shadow-strong">
            <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
              Ready to take the next step?
            </h2>
            <p className="text-lg text-primary-foreground/90 mb-8">
              Join Step Ahead today and start your mentorship journey
            </p>
            <Button size="lg" variant="secondary" onClick={() => navigate("/auth")} className="text-lg px-8">
              Join Now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
