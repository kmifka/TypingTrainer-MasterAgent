import React, { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LESSONS } from '../content/lessons';
import { getExplanationComponent } from '../content/explanationRegistry';
import { useProgressStore } from '../store/useProgressStore';
import { ArrowLeft } from 'lucide-react';

export const LessonExplanation: React.FC = () => {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const unlockLesson = useProgressStore((s) => s.unlockLesson);

  const lesson = useMemo(() => LESSONS.find((l) => l.id === lessonId), [lessonId]);
  const ExplanationComponent = useMemo(() => getExplanationComponent(lesson?.explanationId), [lesson]);

  const handleComplete = () => {
    if (lesson) {
      unlockLesson(lesson.id);
      // Navigate to first exercise
      if (lesson.exercises.length > 0) {
        navigate(`/${lesson.capability}?exercise=${lesson.exercises[0].id}`);
      } else {
        navigate('/dashboard');
      }
    }
  };

  if (!lesson) {
    return <div className="p-8 text-center">Lesson not found</div>;
  }

  if (!ExplanationComponent) {
    // Fallback if no explanation is defined but we landed here
    return (
      <div className="p-8 flex flex-col items-center gap-4">
        <h1 className="text-2xl font-bold">{lesson.title}</h1>
        <p>{lesson.intro}</p>
        <button 
          onClick={handleComplete}
          className="px-6 py-2 bg-primary text-background rounded-lg font-bold"
        >
          Start Exercises
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-white">
      <div className="p-4">
        <button 
          onClick={() => navigate('/dashboard')} 
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={20} /> Back to Dashboard
        </button>
      </div>
      <ExplanationComponent onComplete={handleComplete} />
    </div>
  );
};

export default LessonExplanation;
