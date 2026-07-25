import BrushUnderline from '@/components/shared/BrushUnderline';
import RockHorns from '@/components/shared/RockHorns';
import StarCluster from '@/components/shared/StarCluster';
import TapeLabel from '@/components/shared/TapeLabel';
import TornScrap, { tiltFor } from '@/components/shared/TornScrap';

/**
 * One tribute, as a torn paper scrap pinned to the doodle field.
 *
 * Rotation is between -3 and +3 degrees, derived from the row id so a scrap does
 * not jump to a new angle every time the wall re-renders. Scraps alternate white
 * and red by index. Pinned ones carry a rock-horns icon.
 */
export default function TributeScrap({ item, index = 0, animate = false }) {
  const tone = index % 3 === 1 ? 'red' : 'paper';
  const tilt = tiltFor(item.id);
  const onRed = tone === 'red';

  return (
    <TornScrap
      as="article"
      seed={item.id}
      tone={tone}
      className={`crumple px-6 py-7 ${animate ? 'scrap-in' : ''}`}
      style={{
        '--scrap-rot': `${tilt}deg`,
        '--scrap-from-rot': `${tilt - 5}deg`,
        '--in-delay': `${Math.min(index, 11) * 55}ms`,
        transform: `rotate(${tilt}deg)`,
      }}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        {item.pinned ? (
          <span className="flex items-center gap-2">
            <RockHorns
              size={26}
              color={onRed ? 'var(--punk-paper)' : 'var(--punk-red)'}
              title="Pinned"
            />
          </span>
        ) : (
          <span />
        )}
        <StarCluster
          seed={item.id}
          scale={0.62}
          color={onRed ? 'var(--punk-paper)' : 'var(--punk-red)'}
        />
      </div>

      <p className="m-0" style={{ fontSize: '1.0625rem' }}>
        {item.message}
      </p>

      <div className="mt-6">
        <p
          className="t-heavy-flat m-0"
          style={{ fontSize: '1.35rem', letterSpacing: '0.03em' }}
        >
          {item.name}
        </p>
        <div style={{ maxWidth: '11rem' }}>
          <BrushUnderline
            seed={item.id}
            color={onRed ? 'var(--punk-paper)' : 'var(--punk-red)'}
            strokeWidth={6}
          />
        </div>

        {item.relationship ? (
          <TapeLabel
            size="sm"
            className="mt-3"
            muted={onRed}
          >
            {item.relationship}
          </TapeLabel>
        ) : null}
      </div>
    </TornScrap>
  );
}
