interface KeyMoment {
  timestamp: number;
  title: string;
  what_you_did: string;
  what_to_do_instead: string;
}

interface KeyMomentsCarouselProps {
  moments: KeyMoment[];
  currentIndex: number;
  onNext: () => void;
  onPrev: () => void;
  onMomentClick: (timestamp: number) => void;
  shareCode?: string;
}

export default function KeyMomentsCarousel({ 
  moments, 
  currentIndex, 
  onNext, 
  onPrev,
  onMomentClick,
  shareCode
}: KeyMomentsCarouselProps) {
  if (!moments || moments.length === 0) {
    return (
      <div className="p-6 border border-[#FFD700]/30 bg-black text-center text-gray-500">
        No key moments available
      </div>
    );
  }

  const currentMoment = moments[currentIndex];
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isLastMoment = currentIndex === moments.length - 1;
  const isFirstMoment = currentIndex === 0;

  return (
    <div className="space-y-4">
      {/* Instagram-style Progress Indicator */}
      <div className="flex space-x-1 mb-2">
        {moments.map((_, index) => (
          <div
            key={index}
            className={`h-1 flex-1 rounded-full ${
              index < currentIndex
                ? 'bg-[#FFD700]' // Completed moments
                : index === currentIndex
                ? 'bg-[#FFD700]/70' // Current moment (partially filled)
                : 'bg-black border border-[#FFD700]/30' // Future moments
            }`}
          />
        ))}
      </div>

      {/* Fixed Height Container for Content */}
      <div className="h-64 overflow-y-auto">
        <button
          onClick={() => onMomentClick(currentMoment.timestamp)}
          className="w-full p-6 bg-black border border-[#FFD700]/30 rounded-lg hover:bg-[#FFD700]/5 
                   transition-all text-left space-y-4 h-full"
        >
          {/* Timestamp + Title - Clean */}
          <div className="text-white text-lg font-bold mb-4">
            {formatTime(currentMoment.timestamp)} • {currentMoment.title}
          </div>

          {/* What you did - Minimal */}
          <div className="mb-4">
            <div className="text-red-400 text-sm mb-2">What went wrong</div>
            <div className="text-gray-300 text-sm leading-relaxed">
              {currentMoment.what_you_did}
            </div>
          </div>

          {/* What to do instead - Minimal */}
          <div>
            <div className="text-green-400 text-sm mb-2">Better approach</div>
            <div className="text-gray-300 text-sm leading-relaxed">
              {currentMoment.what_to_do_instead}
            </div>
          </div>
        </button>
      </div>

      {/* Fixed Navigation Buttons - Always in same place */}
      <div className="flex space-x-3 h-12">
        {/* Back Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPrev();
            // Jump to the previous moment's timestamp
            const prevIndex = (currentIndex - 1 + moments.length) % moments.length;
            const prevMoment = moments[prevIndex];
            if (prevMoment) {
              onMomentClick(prevMoment.timestamp);
            }
          }}
          disabled={isFirstMoment}
          className={`flex-1 rounded-lg transition-all font-bold text-sm ${
            isFirstMoment
              ? 'bg-black border border-[#FFD700]/30 text-[#FFD700]/50 cursor-not-allowed'
              : 'bg-black border border-[#FFD700] text-[#FFD700] hover:bg-[#FFD700]/10'
          }`}
        >
          ←
        </button>

        {/* Next Button OR Share Button */}
        {isLastMoment && shareCode ? (
          <button
            onClick={async (e) => {
              e.stopPropagation();
              const shareUrl = `${window.location.origin}/share/${shareCode}`;
              try {
                await navigator.clipboard.writeText(shareUrl);
                const button = e.target as HTMLButtonElement;
                const originalContent = button.innerHTML;
                button.innerHTML = '<div class="text-green-500 font-bold">✓ Copied!</div>';
                button.className = button.className.replace('bg-[#FFD700]', 'bg-green-500');
                setTimeout(() => {
                  button.innerHTML = originalContent;
                  button.className = button.className.replace('bg-green-500', 'bg-[#FFD700]');
                }, 2000);
              } catch (err) {
                alert(`Share URL: ${shareUrl}`);
              }
            }}
            className="flex-1 bg-[#FFD700] text-black font-bold rounded-lg hover:bg-[#FFD700]/80 transition-all p-2"
          >
            <div className="text-xs font-bold">Share with partner</div>
            <div className="text-[10px] font-mono opacity-80 truncate">
              {`${window.location.origin}/share/${shareCode}`}
            </div>
          </button>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onNext();
              // Jump to the next moment's timestamp
              const nextIndex = (currentIndex + 1) % moments.length;
              const nextMoment = moments[nextIndex];
              if (nextMoment) {
                onMomentClick(nextMoment.timestamp);
              }
            }}
            disabled={isLastMoment}
            className={`flex-1 rounded-lg transition-all font-bold text-sm ${
              isLastMoment
                ? 'bg-black border border-[#FFD700]/30 text-[#FFD700]/50 cursor-not-allowed'
                : 'bg-black border border-[#FFD700] text-[#FFD700] hover:bg-[#FFD700]/10'
            }`}
          >
            →
          </button>
        )}
      </div>
    </div>
  );
}

