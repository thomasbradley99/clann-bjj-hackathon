interface Fighter {
  id: string;
  name: string;
  points: number;
  submissions: number;
  blunders: number;
  takedowns: number;
}

interface FighterSelectionProps {
  fighters: Fighter[];
  selectedFighterId: string | null;
  onSelect: (id: string) => void;
}

export default function FighterSelection({ fighters, selectedFighterId, onSelect }: FighterSelectionProps) {
  if (!fighters || fighters.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="text-white text-lg font-bold text-center">Choose Fighter</div>
      <div className="grid grid-cols-2 gap-4">
        {fighters.map((fighter) => {
          const isSelected = selectedFighterId === fighter.id;
          return (
            <button
              key={fighter.id}
              onClick={() => onSelect(fighter.id)}
              className={`
                p-6 bg-black transition-all text-center rounded-lg
                ${isSelected 
                  ? 'border-2 border-white bg-white/5' 
                  : 'border border-gray-600 hover:border-gray-400'
                }
              `}
            >
              {/* Fighter name - simplified */}
              <div className="text-white font-bold text-sm mb-4">
                {fighter.name.split(' ').slice(0, 2).join(' ')}
              </div>

              {/* Just the score - big and clean */}
              <div className="text-white text-3xl font-bold">
                {fighter.points}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

