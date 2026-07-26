import BrushUnderline from '@/components/shared/BrushUnderline';
import RockHorns from '@/components/shared/RockHorns';
import StarCluster from '@/components/shared/StarCluster';
import TapeLabel from '@/components/shared/TapeLabel';
import TornScrap, { tiltFor } from '@/components/shared/TornScrap';
import { postTypes } from '@/config/site.config';

/**
 * One tribute, as a torn paper scrap pinned to the doodle field.
 *
 * Rotation is between -3 and +3 degrees, derived from the row id so a scrap does
 * not jump to a new angle every time the wall re-renders. Scraps alternate white
 * and red by index. Pinned ones carry a rock-horns icon.
 *
 * If the person attached a photo it sits at the top of their own scrap, above
 * their words, uncropped. The same photo also appears as a print in The Tapes;
 * showing it here means the picture and the story that came with it are never
 * separated.
 */
export default function TributeScrap({
  item,
  index = 0,
  animate = false,
  onOpen,
  clamp = true,
}) {
  const tone = index % 3 === 1 ? 'red' : 'paper';
  const tilt = tiltFor(item.id);
  const onRed = tone === 'red';
  const kind = postTypes.find((t) => t.key === item.post_type);

  const body = (
    <>
      <div className="mb-4 flex items-start justify-between gap-3">
        {item.pinned ? (
          <span className="flex items-center gap-2">
            <RockHorns
              size={32}
              color={onRed ? 'var(--punk-paper)' : 'var(--punk-red)'}
              title="Pinned"
            />
          </span>
        ) : (
          <span />
        )}
        <span className="flex items-center gap-3">
          {kind ? (
            <TapeLabel size="sm" muted={onRed}>
              {kind.short}
            </TapeLabel>
          ) : null}
          <StarCluster
            seed={item.id}
            scale={0.62}
            color={onRed ? 'var(--punk-paper)' : 'var(--punk-red)'}
          />
        </span>
      </div>

      {item.media_url ? (
        <div
          className="mb-5"
          style={{
            background: 'var(--punk-paper)',
            padding: '0.6rem 0.6rem 0.9rem',
            boxShadow: '0 4px 14px rgba(10,10,10,0.18)',
          }}
        >
          {/* No cropping: whatever shape the photo is, that is the shape it
              keeps. It is only capped in height — see .scrap-photo__img — so one
              tall portrait cannot set the height of the entire rail. */}
          <img
            src={item.media_url}
            alt={`Photo from ${item.name}`}
            loading="lazy"
            className="scrap-photo__img block w-full"
            style={{ height: 'auto' }}
          />
        </div>
      ) : null}

      <p
        className={`m-0 ${clamp ? 'scrap-clamp' : ''}`}
        style={{ fontSize: '1.0625rem' }}
      >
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
          <TapeLabel size="sm" className="mt-3" muted={onRed}>
            {item.relationship}
          </TapeLabel>
        ) : null}
      </div>
    </>
  );

  const shared = {
    seed: item.id,
    tone,
    className: `crumple px-6 py-7 ${animate ? 'scrap-in' : ''}`,
    style: {
      '--scrap-rot': `${tilt}deg`,
      '--scrap-from-rot': `${tilt - 5}deg`,
      '--in-delay': `${Math.min(index, 11) * 55}ms`,
      transform: `rotate(${tilt}deg)`,
    },
  };

  if (!onOpen) {
    return (
      <TornScrap as="article" {...shared}>
        {body}
      </TornScrap>
    );
  }

  return (
    <TornScrap
      as="button"
      type="button"
      onClick={onOpen}
      aria-label={`Read the whole story from ${item.name}`}
      {...shared}
      className={`${shared.className} scrap-button`}
    >
      {body}
    </TornScrap>
  );
}
