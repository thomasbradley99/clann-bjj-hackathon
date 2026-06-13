interface Submission {
  timestamp: number;
  type: string;
  completed: boolean;
}

interface SubmissionsListProps {
  submissions: Submission[];
  onSubmissionClick: (timestamp: number) => void;
}

export default function SubmissionsList({ submissions, onSubmissionClick }: SubmissionsListProps) {
  if (!submissions || submissions.length === 0) {
    return null;
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatSubmissionType = (type: string) => {
    return type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <div className="mt-4 space-y-2">
      <div className="text-[#FFD700] text-sm font-bold uppercase">Submissions</div>
      {submissions.map((sub, idx) => (
        <button
          key={idx}
          onClick={() => onSubmissionClick(sub.timestamp)}
          className="w-full text-left px-3 py-2 bg-black border border-[#FFD700]/30 
                   hover:border-[#FFD700] hover:bg-[#FFD700]/5 transition-all
                   text-sm text-white flex items-center gap-2"
        >
          <span className="text-[#FFD700]">💀</span>
          <span>{formatTime(sub.timestamp)}</span>
          <span className="text-gray-400">-</span>
          <span>{formatSubmissionType(sub.type)}</span>
          {sub.completed && <span className="text-green-400 text-xs ml-auto">✓</span>}
        </button>
      ))}
    </div>
  );
}


