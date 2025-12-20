'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import {
    User,
    Camera,
    ArrowRight,
    ArrowLeft,
    Check,
    Sparkles,
    Target,
    Bell,
    Users,
    GraduationCap,
    Briefcase,
    Heart,
    Rocket,
    PartyPopper,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

// Onboarding steps
const STEPS = [
    { id: 'welcome', title: 'Welcome', icon: Sparkles },
    { id: 'profile', title: 'Profile', icon: User },
    { id: 'interests', title: 'Interests', icon: Heart },
    { id: 'goals', title: 'Goals', icon: Target },
    { id: 'notifications', title: 'Notifications', icon: Bell },
    { id: 'complete', title: 'Complete', icon: PartyPopper },
];

// Interest options
const INTERESTS = [
    { id: 'tech', label: 'Technology', icon: '💻' },
    { id: 'business', label: 'Business', icon: '📊' },
    { id: 'design', label: 'Design', icon: '🎨' },
    { id: 'marketing', label: 'Marketing', icon: '📣' },
    { id: 'finance', label: 'Finance', icon: '💰' },
    { id: 'health', label: 'Health & Wellness', icon: '🏃' },
    { id: 'education', label: 'Education', icon: '📚' },
    { id: 'creativity', label: 'Creativity', icon: '✨' },
];

// Goal options
const GOALS = [
    { id: 'learn', label: 'Learn New Skills', icon: GraduationCap, desc: 'Take courses and grow' },
    { id: 'network', label: 'Build Network', icon: Users, desc: 'Connect with experts' },
    { id: 'career', label: 'Advance Career', icon: Briefcase, desc: 'Level up professionally' },
    { id: 'create', label: 'Create Content', icon: Rocket, desc: 'Share your knowledge' },
];

// Notification preferences
const NOTIFICATION_PREFS = [
    { id: 'new_content', label: 'New Content', desc: 'When new courses or posts are published' },
    { id: 'messages', label: 'Messages', desc: 'When you receive a new message' },
    { id: 'community', label: 'Community Updates', desc: 'Highlights from the community' },
    { id: 'promotions', label: 'Special Offers', desc: 'Discounts and promotions' },
];

export default function OnboardingPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [currentStep, setCurrentStep] = useState(0);
    const [formData, setFormData] = useState({
        displayName: '',
        bio: '',
        avatarUrl: '',
        interests: [] as string[],
        goals: [] as string[],
        notifications: ['new_content', 'messages'] as string[],
    });

    const progress = ((currentStep + 1) / STEPS.length) * 100;
    const currentStepData = STEPS[currentStep];

    const handleNext = () => {
        if (currentStep < STEPS.length - 1) {
            setCurrentStep(prev => prev + 1);
        }
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const handleComplete = () => {
        toast({
            title: '🎉 Welcome aboard!',
            description: 'Your profile is all set up. Let\'s explore!',
        });
        router.push('/dashboard');
    };

    const toggleInterest = (id: string) => {
        setFormData(prev => ({
            ...prev,
            interests: prev.interests.includes(id)
                ? prev.interests.filter(i => i !== id)
                : [...prev.interests, id],
        }));
    };

    const toggleGoal = (id: string) => {
        setFormData(prev => ({
            ...prev,
            goals: prev.goals.includes(id)
                ? prev.goals.filter(g => g !== id)
                : [...prev.goals, id],
        }));
    };

    const toggleNotification = (id: string) => {
        setFormData(prev => ({
            ...prev,
            notifications: prev.notifications.includes(id)
                ? prev.notifications.filter(n => n !== id)
                : [...prev.notifications, id],
        }));
    };

    // Step content components
    const renderStep = () => {
        switch (currentStepData.id) {
            case 'welcome':
                return (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center py-8"
                    >
                        <div className="text-6xl mb-6">👋</div>
                        <h2 className="text-3xl font-bold mb-4">Welcome to the Community!</h2>
                        <p className="text-muted-foreground text-lg max-w-md mx-auto mb-8">
                            Let's set up your profile in just a few steps. It only takes 2 minutes!
                        </p>
                        <div className="flex justify-center gap-2">
                            {[1, 2, 3, 4, 5].map(i => (
                                <div
                                    key={i}
                                    className={cn(
                                        "w-2 h-2 rounded-full",
                                        i <= 3 ? "bg-primary" : "bg-muted"
                                    )}
                                />
                            ))}
                        </div>
                    </motion.div>
                );

            case 'profile':
                return (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-6"
                    >
                        <div className="text-center mb-8">
                            <h2 className="text-2xl font-bold mb-2">Create Your Profile</h2>
                            <p className="text-muted-foreground">Tell us a bit about yourself</p>
                        </div>

                        {/* Avatar */}
                        <div className="flex justify-center mb-6">
                            <div className="relative">
                                <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
                                    <AvatarImage src={formData.avatarUrl} />
                                    <AvatarFallback className="text-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                        {formData.displayName?.[0]?.toUpperCase() || 'U'}
                                    </AvatarFallback>
                                </Avatar>
                                <Button
                                    size="icon"
                                    className="absolute -bottom-2 -right-2 rounded-full h-8 w-8"
                                    variant="secondary"
                                >
                                    <Camera className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>

                        {/* Name */}
                        <div className="space-y-2">
                            <Label htmlFor="displayName">Display Name</Label>
                            <Input
                                id="displayName"
                                placeholder="How should we call you?"
                                value={formData.displayName}
                                onChange={e => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                            />
                        </div>

                        {/* Bio */}
                        <div className="space-y-2">
                            <Label htmlFor="bio">Short Bio (optional)</Label>
                            <Textarea
                                id="bio"
                                placeholder="Tell the community about yourself..."
                                value={formData.bio}
                                onChange={e => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                                rows={3}
                            />
                        </div>
                    </motion.div>
                );

            case 'interests':
                return (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <div className="text-center mb-8">
                            <h2 className="text-2xl font-bold mb-2">What interests you?</h2>
                            <p className="text-muted-foreground">Select at least 3 topics</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            {INTERESTS.map(interest => (
                                <button
                                    key={interest.id}
                                    onClick={() => toggleInterest(interest.id)}
                                    className={cn(
                                        "p-4 rounded-xl border-2 transition-all text-left",
                                        formData.interests.includes(interest.id)
                                            ? "border-primary bg-primary/5"
                                            : "border-muted hover:border-muted-foreground/30"
                                    )}
                                >
                                    <span className="text-2xl mb-2 block">{interest.icon}</span>
                                    <span className="font-medium">{interest.label}</span>
                                    {formData.interests.includes(interest.id) && (
                                        <Check className="h-4 w-4 text-primary float-right mt-1" />
                                    )}
                                </button>
                            ))}
                        </div>

                        <p className="text-center text-sm text-muted-foreground mt-4">
                            {formData.interests.length} selected
                        </p>
                    </motion.div>
                );

            case 'goals':
                return (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <div className="text-center mb-8">
                            <h2 className="text-2xl font-bold mb-2">What's your main goal?</h2>
                            <p className="text-muted-foreground">We'll personalize your experience</p>
                        </div>

                        <div className="space-y-3">
                            {GOALS.map(goal => {
                                const Icon = goal.icon;
                                const isSelected = formData.goals.includes(goal.id);
                                return (
                                    <button
                                        key={goal.id}
                                        onClick={() => toggleGoal(goal.id)}
                                        className={cn(
                                            "w-full p-4 rounded-xl border-2 flex items-center gap-4 transition-all",
                                            isSelected
                                                ? "border-primary bg-primary/5"
                                                : "border-muted hover:border-muted-foreground/30"
                                        )}
                                    >
                                        <div className={cn(
                                            "h-12 w-12 rounded-full flex items-center justify-center",
                                            isSelected ? "bg-primary text-primary-foreground" : "bg-muted"
                                        )}>
                                            <Icon className="h-6 w-6" />
                                        </div>
                                        <div className="flex-1 text-left">
                                            <p className="font-medium">{goal.label}</p>
                                            <p className="text-sm text-muted-foreground">{goal.desc}</p>
                                        </div>
                                        {isSelected && <Check className="h-5 w-5 text-primary" />}
                                    </button>
                                );
                            })}
                        </div>
                    </motion.div>
                );

            case 'notifications':
                return (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <div className="text-center mb-8">
                            <h2 className="text-2xl font-bold mb-2">Stay in the loop</h2>
                            <p className="text-muted-foreground">Choose what you'd like to hear about</p>
                        </div>

                        <div className="space-y-3">
                            {NOTIFICATION_PREFS.map(pref => {
                                const isEnabled = formData.notifications.includes(pref.id);
                                return (
                                    <button
                                        key={pref.id}
                                        onClick={() => toggleNotification(pref.id)}
                                        className={cn(
                                            "w-full p-4 rounded-xl border-2 flex items-center justify-between transition-all",
                                            isEnabled
                                                ? "border-primary bg-primary/5"
                                                : "border-muted hover:border-muted-foreground/30"
                                        )}
                                    >
                                        <div className="text-left">
                                            <p className="font-medium">{pref.label}</p>
                                            <p className="text-sm text-muted-foreground">{pref.desc}</p>
                                        </div>
                                        <div className={cn(
                                            "h-6 w-6 rounded-full flex items-center justify-center",
                                            isEnabled ? "bg-primary" : "bg-muted"
                                        )}>
                                            {isEnabled && <Check className="h-4 w-4 text-primary-foreground" />}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </motion.div>
                );

            case 'complete':
                return (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-center py-8"
                    >
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.2, type: 'spring' }}
                            className="text-7xl mb-6"
                        >
                            🎉
                        </motion.div>
                        <h2 className="text-3xl font-bold mb-4">You're all set!</h2>
                        <p className="text-muted-foreground text-lg max-w-md mx-auto mb-8">
                            Welcome to the community, {formData.displayName || 'friend'}!
                            Your personalized experience awaits.
                        </p>

                        <div className="flex flex-wrap justify-center gap-2 mb-8">
                            {formData.interests.slice(0, 4).map(id => {
                                const interest = INTERESTS.find(i => i.id === id);
                                return interest ? (
                                    <Badge key={id} variant="secondary" className="text-sm py-1">
                                        {interest.icon} {interest.label}
                                    </Badge>
                                ) : null;
                            })}
                        </div>
                    </motion.div>
                );
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-muted/30">
            <Card className="w-full max-w-lg shadow-xl">
                {/* Progress */}
                <div className="p-4 border-b">
                    <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                        <span>Step {currentStep + 1} of {STEPS.length}</span>
                        <span>{Math.round(progress)}% complete</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                </div>

                {/* Step indicators */}
                <div className="flex justify-center gap-2 py-4 border-b">
                    {STEPS.map((step, i) => {
                        const Icon = step.icon;
                        return (
                            <div
                                key={step.id}
                                className={cn(
                                    "h-10 w-10 rounded-full flex items-center justify-center transition-all",
                                    i < currentStep
                                        ? "bg-primary text-primary-foreground"
                                        : i === currentStep
                                            ? "bg-primary/20 text-primary ring-2 ring-primary"
                                            : "bg-muted text-muted-foreground"
                                )}
                            >
                                {i < currentStep ? (
                                    <Check className="h-5 w-5" />
                                ) : (
                                    <Icon className="h-5 w-5" />
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Content */}
                <CardContent className="p-6">
                    <AnimatePresence mode="wait">
                        {renderStep()}
                    </AnimatePresence>
                </CardContent>

                {/* Navigation */}
                <div className="p-4 border-t flex justify-between">
                    <Button
                        variant="ghost"
                        onClick={handleBack}
                        disabled={currentStep === 0}
                        className="gap-2"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>

                    {currentStep === STEPS.length - 1 ? (
                        <Button
                            onClick={handleComplete}
                            className="gap-2 bg-gradient-to-r from-violet-600 to-purple-600"
                        >
                            <Rocket className="h-4 w-4" />
                            Get Started
                        </Button>
                    ) : (
                        <Button onClick={handleNext} className="gap-2">
                            Continue
                            <ArrowRight className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </Card>
        </div>
    );
}
