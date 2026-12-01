import { HugeiconsIcon } from "@hugeicons/react";
import {
  Activity as ActivityBase,
  ArrowRight as ArrowRightBase,
  ArrowUpRight as ArrowUpRightBase,
  BarChart as BarChartBase,
  Beaker as BeakerBase,
  Bell as BellBase,
  BookOpen as BookOpenBase,
  Checkmark,
  ChevronDown as ChevronDownBase,
  Copy as CopyBase,
  DashboardSpeedIcon as GaugeBase,
  FileCode as FileCodeBase,
  FlaskConical as FlaskConicalBase,
  Github as GithubBase,
  Layers as LayersBase,
  List as ListBase,
  Menu as MenuBase,
  Monitor as MonitorBase,
  Moon as MoonBase,
  Pause as PauseBase,
  Play as PlayBase,
  Plug as PlugBase,
  Radio as RadioBase,
  Refresh as RefreshBase,
  ScrollText as ScrollTextBase,
  Search01Icon as SearchBase,
  Server as ServerBase,
  Settings as SettingsBase,
  ShieldCheck as ShieldCheckBase,
  SkipForward as SkipForwardBase,
  Sun as SunBase,
  Terminal as TerminalBase,
  Users as UsersBase,
  Wallet as WalletBase,
  X as XBase,
  Zap as ZapBase,
} from "@hugeicons/core-free-icons";
import type { ComponentProps, ReactElement } from "react";

type HugeIcon = ComponentProps<typeof HugeiconsIcon>["icon"];

export type IconProps = {
  size?: number;
  strokeWidth?: number;
  className?: string;
  color?: string;
};

function icon(base: HugeIcon) {
  return function IconComponent({
    size = 16,
    strokeWidth = 1.75,
    ...rest
  }: IconProps): ReactElement {
    return (
      <HugeiconsIcon
        icon={base}
        size={size}
        strokeWidth={strokeWidth}
        {...rest}
      />
    );
  };
}

/** Same names as lucide-react so call sites keep working unchanged. */
export const Activity = icon(ActivityBase);
export const ArrowRight = icon(ArrowRightBase);
export const ArrowUpRight = icon(ArrowUpRightBase);
export const BarChart3 = icon(BarChartBase);
export const Beaker = icon(BeakerBase);
export const Bell = icon(BellBase);
export const BookOpen = icon(BookOpenBase);
export const Check = icon(Checkmark);
export const ChevronDown = icon(ChevronDownBase);
export const Copy = icon(CopyBase);
export const FileCode2 = icon(FileCodeBase);
export const FlaskConical = icon(FlaskConicalBase);
export const Gauge = icon(GaugeBase);
export const Github = icon(GithubBase);
export const Layers = icon(LayersBase);
export const List = icon(ListBase);
export const Menu = icon(MenuBase);
export const Monitor = icon(MonitorBase);
export const Moon = icon(MoonBase);
export const Pause = icon(PauseBase);
export const Play = icon(PlayBase);
export const Plug = icon(PlugBase);
export const Radio = icon(RadioBase);
export const RotateCcw = icon(RefreshBase);
export const ScrollText = icon(ScrollTextBase);
export const Search = icon(SearchBase);
export const Server = icon(ServerBase);
export const Settings = icon(SettingsBase);
export const ShieldCheck = icon(ShieldCheckBase);
export const SkipForward = icon(SkipForwardBase);
export const Sun = icon(SunBase);
export const Terminal = icon(TerminalBase);
export const Users = icon(UsersBase);
export const Wallet = icon(WalletBase);
export const X = icon(XBase);
export const Zap = icon(ZapBase);
