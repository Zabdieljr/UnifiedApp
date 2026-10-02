'use client';

import { useRef } from 'react';
import { useTranslations } from 'next-intl';
import { toPng } from 'html-to-image';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Download, Share2, Award } from 'lucide-react';
import { Course } from '@/types/academy';

interface CertificateGeneratorProps {
    course: Course;
    userName: string;
    completedDate: Date;
    certificateId: string;
}

export function CertificateGenerator({
    course,
    userName,
    completedDate,
    certificateId
}: CertificateGeneratorProps) {
    const t = useTranslations('academy.certificate');
    const certificateRef = useRef<HTMLDivElement>(null);

    const downloadCertificate = async () => {
        if (!certificateRef.current) return;

        try {
            const dataUrl = await toPng(certificateRef.current, {
                quality: 1,
                pixelRatio: 2,
            });

            const link = document.createElement('a');
            link.download = `certificate-${course.title.replace(/\s+/g, '-').toLowerCase()}.png`;
            link.href = dataUrl;
            link.click();
        } catch (error) {
            console.error('Failed to generate certificate:', error);
        }
    };

    const shareCertificate = async () => {
        const shareText = `🎓 I just completed "${course.title}" on BEZA UnifiedAPP Academy! #LearningNeverStops`;

        if (navigator.share) {
            await navigator.share({
                title: t('shareTitle'),
                text: shareText,
            });
        } else {
            // Fallback: copy to clipboard
            await navigator.clipboard.writeText(shareText);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
        >
            {/* Certificate Preview */}
            <div
                ref={certificateRef}
                className="relative w-full max-w-3xl mx-auto aspect-[1.4/1] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
            >
                {/* Decorative Elements */}
                <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
                <div className="absolute top-0 left-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

                {/* Content */}
                <div className="relative h-full flex flex-col items-center justify-center p-8 text-center">
                    {/* Header */}
                    <div className="flex items-center gap-2 mb-4">
                        <Award className="w-8 h-8 text-yellow-500" />
                        <span className="text-sm font-medium text-yellow-500 tracking-widest uppercase">
                            {t('title')}
                        </span>
                    </div>

                    {/* Title */}
                    <h2 className="text-3xl md:text-4xl font-bold text-white mb-2">
                        {course.title}
                    </h2>

                    {/* Divider */}
                    <div className="w-32 h-1 bg-gradient-to-r from-transparent via-primary to-transparent my-6" />

                    {/* User Name */}
                    <p className="text-muted-foreground mb-1">{t('certifies')}</p>
                    <h3 className="text-2xl font-bold text-white mb-6">
                        {userName}
                    </h3>

                    {/* Completion Info */}
                    <p className="text-sm text-muted-foreground">
                        has successfully completed this course on
                    </p>
                    <p className="text-white font-medium">
                        {completedDate.toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                        })}
                    </p>

                    {/* Certificate ID */}
                    <div className="absolute bottom-4 left-0 right-0 text-center">
                        <p className="text-xs text-muted-foreground/50">
                            {t('id', { id: certificateId })}
                        </p>
                    </div>

                    {/* Instructor Signature */}
                    <div className="absolute bottom-8 right-8 text-right">
                        <p className="text-sm text-white font-medium">{course.instructor.name}</p>
                        <p className="text-xs text-muted-foreground">{t('instructor')}</p>
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center gap-4">
                <Button onClick={downloadCertificate} className="gap-2">
                    <Download className="w-4 h-4" />
                    {t('download')}
                </Button>
                <Button variant="outline" onClick={shareCertificate} className="gap-2">
                    <Share2 className="w-4 h-4" />
                    {t('share')}
                </Button>
            </div>
        </motion.div>
    );
}
