import type { Figure } from '../content/schema';
import { loopConfigOf } from '../content/load';
import { LoopScene, type SceneEvent } from './LoopScene';
import { ChainFigure, ChargesFigure, ColorsFigure, HeightsFigure, LadderFigure, LanesFigure, MarblesFigure, PumpFigure, ResistorFigure, SeatsFigure, SeriesFigure, StrawsFigure, SymbolsFigure, ToleranceFigure, WireFigure } from './figures';

/** Draws whichever picture or simulation a lesson screen asks for. */
export function FigureView({ figure, interactive = false, onEvent }: { figure: Figure; interactive?: boolean; onEvent?: SceneEvent }) {
  const props = { config: figure.config, interactive, onEvent };
  return (
    <figure className="m-0">
      {figure.scene === 'loop' && <LoopScene config={loopConfigOf(figure)} interactive={interactive} onEvent={onEvent} />}
      {figure.scene === 'chain' && <ChainFigure {...props} />}
      {figure.scene === 'marbles' && <MarblesFigure {...props} />}
      {figure.scene === 'charges' && <ChargesFigure {...props} />}
      {figure.scene === 'lanes' && <LanesFigure {...props} />}
      {figure.scene === 'seats' && <SeatsFigure {...props} />}
      {figure.scene === 'ladder' && <LadderFigure {...props} />}
      {figure.scene === 'resistor' && <ResistorFigure {...props} />}
      {figure.scene === 'pump' && <PumpFigure {...props} />}
      {figure.scene === 'heights' && <HeightsFigure {...props} />}
      {figure.scene === 'wire' && <WireFigure {...props} />}
      {figure.scene === 'straws' && <StrawsFigure {...props} />}
      {figure.scene === 'symbols' && <SymbolsFigure {...props} />}
      {figure.scene === 'colors' && <ColorsFigure {...props} />}
      {figure.scene === 'tolerance' && <ToleranceFigure {...props} />}
      {figure.scene === 'series' && <SeriesFigure {...props} />}
      {figure.caption && <figcaption className="mt-1 text-center text-sm text-ink-soft">{figure.caption}</figcaption>}
    </figure>
  );
}
