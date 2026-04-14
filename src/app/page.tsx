'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, onAuthStateChanged } from 'firebase/auth';
import { initializeFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Lock, Loader2, AlertTriangle, Mail, ArrowRight, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ForgotPasswordDialog } from '@/components/auth/forgot-password-dialog';
import { useBrand } from '@/context/brand-context';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

const googleProvider = new GoogleAuthProvider();

// Animation 1: Floating shapes (works on gradients)
function FloatingAnimation() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <motion.div
        className="absolute w-72 h-72 rounded-full bg-white/10 blur-3xl"
        animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        style={{ top: '10%', left: '10%' }}
      />
      <motion.div
        className="absolute w-96 h-96 rounded-full bg-white/5 blur-3xl"
        animate={{ x: [0, -30, 0], y: [0, 50, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        style={{ bottom: '10%', right: '10%' }}
      />
      <motion.div
        className="absolute w-48 h-48 rounded-full bg-white/10 blur-2xl"
        animate={{ x: [0, 20, 0], y: [0, -20, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        style={{ top: '50%', left: '30%' }}
      />
    </div>
  );
}

// Animation 2: Pulse effect (works on images)
function PulseAnimation() {
  return (
    <motion.div
      className="absolute inset-0 bg-gradient-to-br from-white/0 via-white/10 to-white/0 pointer-events-none"
      animate={{ opacity: [0, 0.15, 0] }}
      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

// Animation 3: Ken Burns effect (zoom/pan for images)
function KenBurnsAnimation() {
  return (
    <motion.div
      className="absolute inset-0 pointer-events-none"
      animate={{ scale: [1, 1.1, 1], x: [0, 20, 0] }}
      transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

// Animation 4: Shimmer effect (sweeping light)
function ShimmerAnimation() {
  return (
    <motion.div
      className="absolute inset-0 pointer-events-none overflow-hidden"
    >
      <motion.div
        className="absolute w-1/2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"
        animate={{ x: ['-100%', '300%'] }}
        transition={{ duration: 3, repeat: Infinity, repeatDelay: 2, ease: "easeInOut" }}
      />
    </motion.div>
  );
}

// Animation 5: Particles effect
function ParticlesAnimation() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-white/30 rounded-full"
          initial={{
            x: `${Math.random() * 100}%`,
            y: '100%',
            opacity: 0
          }}
          animate={{
            y: '-10%',
            opacity: [0, 0.5, 0],
          }}
          transition={{
            duration: 4 + Math.random() * 4,
            repeat: Infinity,
            delay: Math.random() * 5,
            ease: "linear"
          }}
          style={{ left: `${Math.random() * 100}%` }}
        />
      ))}
    </div>
  );
}

// Get animation component based on type
function getAnimationComponent(type: string | undefined) {
  switch (type) {
    case 'floating': return <FloatingAnimation />;
    case 'pulse': return <PulseAnimation />;
    case 'kenburns': return null; // Ken Burns is applied to the image itself
    case 'shimmer': return <ShimmerAnimation />;
    case 'particles': return <ParticlesAnimation />;
    default: return null;
  }
}

// Logo size classes
const LOGO_SIZES = {
  small: 'w-12 h-12',
  medium: 'w-20 h-20',
  large: 'w-28 h-28',
  xlarge: 'w-36 h-36',
};

// Logo animation variants
const logoAnimationVariants = {
  bounce: {
    animate: { y: [0, -10, 0] },
    transition: { duration: 2, repeat: Infinity, ease: 'easeInOut' },
  },
  pulse: {
    animate: { scale: [1, 1.05, 1] },
    transition: { duration: 2, repeat: Infinity, ease: 'easeInOut' },
  },
  spin: {
    animate: { rotate: 360 },
    transition: { duration: 20, repeat: Infinity, ease: 'linear' },
  },
  float: {
    animate: { y: [0, -8, 0], x: [0, 3, 0] },
    transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
  },
  none: {
    animate: {},
    transition: {},
  },
};

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isGoogleLoggingIn, setIsGoogleLoggingIn] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const { auth } = initializeFirebase();
  const { brand, isLoading: isBrandLoading } = useBrand();

  const loginConfig = brand?.loginPage;
  const identity = brand?.identity;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace('/community');
      } else {
        setIsLoading(false);
      }
    });
    return () => unsubscribe();
  }, [auth, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);

      // SECURITY: Log successful login
      const { logLoginSuccessAction } = await import('@/app/actions/auth-logging-actions');
      await logLoginSuccessAction(userCredential.user.uid, email);

      toast({ title: 'Welcome back!', description: `Signed in as ${email}` });
      router.push('/community');
    } catch (error: any) {
      // SECURITY: Log failed login and check for brute force
      const { logLoginFailureAction } = await import('@/app/actions/auth-logging-actions');
      const { shouldChallenge, isBlocked } = await logLoginFailureAction(email, error.code);

      if (isBlocked) {
        setError('Too many failed attempts. Account temporarily locked. Try again in 15 minutes.');
      } else if (shouldChallenge) {
        setError('Multiple failed attempts detected. Please verify your credentials carefully.');
      } else {
        const errorMessage = error.code === 'auth/wrong-password'
          ? 'Incorrect password. Please try again.'
          : error.code === 'auth/user-not-found'
            ? 'No account found with this email.'
            : 'Login failed. Please check your credentials.';
        setError(errorMessage);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoggingIn(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      toast({ title: 'Welcome!', description: 'Signed in with Google' });
      router.push('/community');
    } catch (error: any) {
      setError('Google sign-in failed. Please try again.');
    } finally {
      setIsGoogleLoggingIn(false);
    }
  };

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen w-full items-center justify-center"
        style={{
          background: `linear-gradient(135deg, ${loginConfig?.gradientFrom || '#8B5CF6'}, ${loginConfig?.gradientTo || '#D8B4FE'})`
        }}
      >
        <Loader2 className="h-12 w-12 animate-spin text-white" />
      </div>
    );
  }

  const isSplit = loginConfig?.layout === 'split-left' || loginConfig?.layout === 'split-right';
  const isLeft = loginConfig?.layout === 'split-left';
  const isImage = loginConfig?.backgroundType === 'image' && loginConfig?.backgroundImage;
  const showBrandingOnImage = loginConfig?.showBrandingOnImage ?? false;
  const animationType = loginConfig?.animationType || 'none';

  return (
    <div className="flex min-h-screen w-full">
      {/* Banner/Image Section */}
      {isSplit && (
        <motion.div
          className={cn(
            "hidden lg:flex lg:w-1/2 relative items-center justify-center overflow-hidden",
            isLeft ? "order-first" : "order-last"
          )}
          style={{
            background: isImage
              ? undefined
              : `linear-gradient(135deg, ${loginConfig?.gradientFrom || '#8B5CF6'}, ${loginConfig?.gradientTo || '#D8B4FE'})`,
          }}
          // Ken Burns animation applied to container
          animate={animationType === 'kenburns' ? { scale: [1, 1.05, 1] } : undefined}
          transition={animationType === 'kenburns' ? { duration: 15, repeat: Infinity, ease: "easeInOut" } : undefined}
        >
          {/* Background Image */}
          {isImage && (
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{
                transform: `scale(${(loginConfig.imageScale || 100) / 100})`,
              }}
            >
              <Image
                src={loginConfig.backgroundImage!}
                alt="Login background"
                fill
                sizes="50vw"
                className={cn(
                  animationType === 'kenburns' && "scale-110"
                )}
                style={{
                  objectFit: loginConfig.imageFit || 'contain',
                  objectPosition: loginConfig.imagePosition || 'center',
                }}
                priority
              />
            </div>
          )}

          {/* Overlay */}
          {loginConfig?.overlayOpacity && loginConfig.overlayOpacity > 0 && (
            <div
              className="absolute inset-0 bg-black z-10"
              style={{ opacity: loginConfig.overlayOpacity / 100 }}
            />
          )}

          {/* Animation Layer */}
          <div className="absolute inset-0 z-20">
            {getAnimationComponent(animationType)}
          </div>

          {/* Branding Content - Only show if enabled or not using image */}
          {(!isImage || showBrandingOnImage) && (
            <div className="relative z-30 text-center text-white max-w-md p-12">
              {identity?.logoUrl ? (
                <motion.div
                  className="relative w-24 h-24 mx-auto mb-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <Image
                    src={identity.logoUrl}
                    alt={identity.name}
                    fill
                    sizes="96px"
                    className="object-contain"
                  />
                </motion.div>
              ) : (
                <motion.div
                  className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <Sparkles className="h-12 w-12 text-white" />
                </motion.div>
              )}

              <motion.h1
                className="text-4xl font-bold mb-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                {identity?.name || 'Welcome'}
              </motion.h1>

              {loginConfig?.showTagline && identity?.tagline && (
                <motion.p
                  className="text-xl text-white/80"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  {identity.tagline}
                </motion.p>
              )}
            </div>
          )}
        </motion.div>
      )}

      {/* Form Section */}
      <div
        className={cn(
          "flex flex-1 items-center justify-center p-8 relative overflow-hidden",
        )}
        style={!isSplit ? {
          background: `linear-gradient(135deg, ${loginConfig?.gradientFrom || '#8B5CF6'}, ${loginConfig?.gradientTo || '#D8B4FE'})`,
        } : undefined}
      >
        {/* Animation on form side for centered layout */}
        {!isSplit && animationType !== 'none' && getAnimationComponent(animationType)}

        <motion.div
          className={cn(
            "w-full max-w-md relative z-10",
            isSplit ? "bg-transparent" : "bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8"
          )}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          {/* Header with Animated Logo */}
          <div className="text-center mb-8">
            {/* Animated Logo Display */}
            {loginConfig?.showFormLogo !== false && (
              <motion.div
                className="mx-auto mb-6"
                {...logoAnimationVariants[loginConfig?.logoAnimation || 'none']}
              >
                {identity?.logoUrl ? (
                  <div className={cn(
                    "relative mx-auto",
                    LOGO_SIZES[loginConfig?.logoSize || 'medium']
                  )}>
                    <Image
                      src={identity.logoUrl}
                      alt={identity.name}
                      fill
                      sizes="112px"
                      className="object-contain"
                    />
                  </div>
                ) : (
                  <div className={cn(
                    "mx-auto rounded-xl bg-primary/10 flex items-center justify-center",
                    LOGO_SIZES[loginConfig?.logoSize || 'medium']
                  )}>
                    <span className={cn(
                      "font-bold text-primary",
                      loginConfig?.logoSize === 'small' && "text-lg",
                      loginConfig?.logoSize === 'medium' && "text-2xl",
                      loginConfig?.logoSize === 'large' && "text-4xl",
                      loginConfig?.logoSize === 'xlarge' && "text-5xl",
                    )}>
                      {identity?.name?.charAt(0) || 'M'}
                    </span>
                  </div>
                )}
              </motion.div>
            )}

            {/* Community Name (for split layouts) */}
            {isSplit && loginConfig?.showFormLogo !== false && (
              <motion.h1
                className="text-xl font-bold text-foreground mb-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {identity?.name || 'Community'}
              </motion.h1>
            )}

            <h2 className={cn(
              "text-2xl font-bold",
              isSplit ? "text-foreground" : "text-gray-900"
            )}>
              {loginConfig?.welcomeText || 'Welcome Back'}
            </h2>
            <p className={cn(
              "text-sm mt-1",
              isSplit ? "text-muted-foreground" : "text-gray-500"
            )}>
              Enter your credentials to continue
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className={isSplit ? "" : "text-gray-700"}>Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-12 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className={isSplit ? "" : "text-gray-700"}>Password</Label>
                <ForgotPasswordDialog>
                  <span className="text-sm text-primary hover:underline cursor-pointer">
                    Forgot password?
                  </span>
                </ForgotPasswordDialog>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 h-12 rounded-xl"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox id="remember-me" />
              <Label htmlFor="remember-me" className={cn("text-sm font-normal", isSplit ? "" : "text-gray-600")}>
                Remember me
              </Label>
            </div>

            <Button
              type="submit"
              className="w-full h-12 rounded-xl text-base font-medium group"
              disabled={isLoggingIn}
            >
              {isLoggingIn ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  Sign In
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className={cn("w-full border-t", isSplit ? "border-border" : "border-gray-200")} />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className={cn("px-2", isSplit ? "bg-background text-muted-foreground" : "bg-white text-gray-400")}>
                Or continue with
              </span>
            </div>
          </div>

          {/* Google Button */}
          <Button
            type="button"
            variant="outline"
            className="w-full h-12 rounded-xl"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoggingIn}
          >
            {isGoogleLoggingIn ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                Sign in with Google
              </>
            )}
          </Button>

          {/* Register Link */}
          <p className={cn("mt-6 text-center text-sm", isSplit ? "text-muted-foreground" : "text-gray-500")}>
            Don't have an account?{' '}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Register
            </Link>
          </p>

          {/* Discover Hub entrance */}
          <div className={cn("mt-4 pt-4 border-t text-center", isSplit ? "border-border" : "border-gray-200")}>
            <Link
              href="/discover"
              className={cn(
                "inline-flex items-center gap-1.5 text-xs transition-colors",
                isSplit ? "text-muted-foreground hover:text-foreground" : "text-gray-400 hover:text-gray-700"
              )}
            >
              <Sparkles className="h-3 w-3" />
              Explore the platform without logging in
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
