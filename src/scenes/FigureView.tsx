import type { Figure } from '../content/schema';
import { loopConfigOf } from '../content/load';
import { LoopScene, type SceneEvent } from './LoopScene';
import { LegendFigure, SchematicFigure } from './schematic';
import { BreadboardFigure } from './breadboard';
import { MultimeterFigure, OhmsFigure, SortFigure } from './bench';
import { CellsFigure, PotFigure } from './divider';
import { EnergyFigure, HeatFigure, PacksFigure, PowerFigure, RatingsFigure, RuntimeFigure, SplitFigure } from './power';
import { BucketFigure, CapSumFigure, RippleFigure } from './capuse';
import { CapCodeFigure, CapFitFigure } from './capparts';
import { CurvesFigure, RcFigure } from './capacitor';
import { DiodePartsFigure, IvCurveFigure } from './diode';
import { DatasheetFigure, StdValuesFigure, ValveFigure } from './ledparts';
import { BjtSwitchFigure, TapFigure } from './bjt';
import { MosSwitchFigure, TransPartsFigure } from './mosfet';
import { FlybackFigure, PullFigure, RelayFigure } from './loads';
import { DevBoardFigure, GadgetFigure } from './esp32';
import { AmpFigure, SignalKindFigure } from './amps';
import { OpAmpFigure, SensorFigure } from './opamp';
import { AcDcFigure, ScopeFigure, WaveFigure } from './waves';
import { CoilFigure, FilterFigure, ReactanceFigure } from './filters';
import { MainsFigure, RectifierFigure, RegulatorFigure, TransformerFigure } from './supply';
import { BlocksFigure, BudgetFigure, NightLightFigure, SheetFigure } from './project';
import { ChainFigure, ChargesFigure, ColorsFigure, FamilyFigure, GraphFigure, HeightsFigure, LadderFigure, LanesFigure, MarblesFigure, OhmLabFigure, PumpFigure, ResistorFigure, SeatsFigure, SeriesFigure, StrawsFigure, SymbolsFigure, ToleranceFigure, WireFigure } from './figures';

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
      {figure.scene === 'ohmlab' && <OhmLabFigure {...props} />}
      {figure.scene === 'graph' && <GraphFigure {...props} />}
      {figure.scene === 'family' && <FamilyFigure {...props} />}
      {figure.scene === 'schematic' && <SchematicFigure {...props} />}
      {figure.scene === 'legend' && <LegendFigure {...props} />}
      {figure.scene === 'breadboard' && <BreadboardFigure {...props} />}
      {figure.scene === 'multimeter' && <MultimeterFigure {...props} />}
      {figure.scene === 'ohms' && <OhmsFigure {...props} />}
      {figure.scene === 'sort' && <SortFigure {...props} />}
      {figure.scene === 'pot' && <PotFigure {...props} />}
      {figure.scene === 'cells' && <CellsFigure {...props} />}
      {figure.scene === 'energy' && <EnergyFigure {...props} />}
      {figure.scene === 'power' && <PowerFigure {...props} />}
      {figure.scene === 'ratings' && <RatingsFigure {...props} />}
      {figure.scene === 'runtime' && <RuntimeFigure {...props} />}
      {figure.scene === 'packs' && <PacksFigure {...props} />}
      {figure.scene === 'heat' && <HeatFigure {...props} />}
      {figure.scene === 'split' && <SplitFigure {...props} />}
      {figure.scene === 'bucket' && <BucketFigure {...props} />}
      {figure.scene === 'capsum' && <CapSumFigure {...props} />}
      {figure.scene === 'ripple' && <RippleFigure {...props} />}
      {figure.scene === 'capcode' && <CapCodeFigure {...props} />}
      {figure.scene === 'capfit' && <CapFitFigure {...props} />}
      {figure.scene === 'rc' && <RcFigure {...props} />}
      {figure.scene === 'curves' && <CurvesFigure {...props} />}
      {figure.scene === 'ivcurve' && <IvCurveFigure {...props} />}
      {figure.scene === 'diodeparts' && <DiodePartsFigure {...props} />}
      {figure.scene === 'valve' && <ValveFigure {...props} />}
      {figure.scene === 'datasheet' && <DatasheetFigure {...props} />}
      {figure.scene === 'stdvalues' && <StdValuesFigure {...props} />}
      {figure.scene === 'bjtswitch' && <BjtSwitchFigure {...props} />}
      {figure.scene === 'tap' && <TapFigure {...props} />}
      {figure.scene === 'mosswitch' && <MosSwitchFigure {...props} />}
      {figure.scene === 'transparts' && <TransPartsFigure {...props} />}
      {figure.scene === 'flyback' && <FlybackFigure {...props} />}
      {figure.scene === 'relay' && <RelayFigure {...props} />}
      {figure.scene === 'pull' && <PullFigure {...props} />}
      {figure.scene === 'signalkind' && <SignalKindFigure {...props} />}
      {figure.scene === 'amp' && <AmpFigure {...props} />}
      {figure.scene === 'reactance' && <ReactanceFigure {...props} />}
      {figure.scene === 'coil' && <CoilFigure {...props} />}
      {figure.scene === 'filter' && <FilterFigure {...props} />}
      {figure.scene === 'transformer' && <TransformerFigure {...props} />}
      {figure.scene === 'rectifier' && <RectifierFigure {...props} />}
      {figure.scene === 'regulator' && <RegulatorFigure {...props} />}
      {figure.scene === 'mains' && <MainsFigure {...props} />}
      {figure.scene === 'sheet' && <SheetFigure {...props} />}
      {figure.scene === 'blocks' && <BlocksFigure {...props} />}
      {figure.scene === 'budget' && <BudgetFigure {...props} />}
      {figure.scene === 'nightlight' && <NightLightFigure {...props} />}
      {figure.scene === 'acdc' && <AcDcFigure {...props} />}
      {figure.scene === 'wave' && <WaveFigure {...props} />}
      {figure.scene === 'scope' && <ScopeFigure {...props} />}
      {figure.scene === 'opamp' && <OpAmpFigure {...props} />}
      {figure.scene === 'sensor' && <SensorFigure {...props} />}
      {figure.scene === 'devboard' && <DevBoardFigure {...props} />}
      {figure.scene === 'gadget' && <GadgetFigure {...props} />}
      {figure.caption && <figcaption className="mt-1 mb-3 text-center text-sm text-ink-soft">{figure.caption}</figcaption>}
    </figure>
  );
}
