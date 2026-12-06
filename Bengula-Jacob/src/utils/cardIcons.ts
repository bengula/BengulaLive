/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Icons that article ```cards blocks can name (`icon: Landmark`, `credit-card`, …).
 *
 * This used to be `import * as Icons from "lucide-react"`, which put all ~1,600
 * Lucide icons (about 1.4 MB of source) into the JavaScript bundle every visitor
 * downloads, to serve the 100 that articles actually use.
 *
 * TO USE A NEW ICON IN AN ARTICLE: add its Lucide name to the import and the
 * object below. `npm run validate` (run first by `npm run build`) fails on any
 * card icon that is not listed here, so a missing one cannot ship as a "?".
 */
import type { LucideIcon } from "lucide-react";
import {
  Activity, AlertTriangle, ArrowDownUp, ArrowLeftRight, ArrowRightLeft, BadgeCheck,
  BadgePercent, Banknote, Briefcase, Building2, Calculator, CalendarClock,
  CalendarRange, CalendarX, CandlestickChart, Car, CheckCircle2, CircleAlert,
  CircleX, ClipboardCheck, ClipboardList, Clock, Coins, CreditCard,
  Divide, DoorOpen, Droplets, Factory, FileCheck, FileLock2,
  FileSearch, FileSignature, FileSpreadsheet, FileText, FileWarning, FileX,
  Files, Fingerprint, Flame, Gauge, Gavel, GitBranch,
  GitCompareArrows, Globe, GraduationCap, HandCoins, Handshake, HeartPulse,
  HelpCircle, Home, Hourglass, Landmark, Layers, Layers3,
  Leaf, LineChart, Link, ListChecks, Map, MapPin,
  MessageCircle, Minus, Package, Percent, Phone, PieChart,
  PiggyBank, Receipt, RefreshCw, RotateCcw, Scale, ScrollText,
  Search, Share2, Shield, ShieldAlert, ShieldCheck, Smartphone,
  Sparkles, Split, SplitSquareHorizontal, Sprout, Store, Target,
  Timer, TrendingDown, TrendingUp, TriangleAlert, Truck, Umbrella,
  User, UserCheck, UserMinus, UserX, Users, Vote,
  Wallet, Warehouse, Waves, XCircle, Zap,
} from "lucide-react";

export const CARD_ICONS: Record<string, LucideIcon> = {
  Activity, AlertTriangle, ArrowDownUp, ArrowLeftRight, ArrowRightLeft, BadgeCheck,
  BadgePercent, Banknote, Briefcase, Building2, Calculator, CalendarClock,
  CalendarRange, CalendarX, CandlestickChart, Car, CheckCircle2, CircleAlert,
  CircleX, ClipboardCheck, ClipboardList, Clock, Coins, CreditCard,
  Divide, DoorOpen, Droplets, Factory, FileCheck, FileLock2,
  FileSearch, FileSignature, FileSpreadsheet, FileText, FileWarning, FileX,
  Files, Fingerprint, Flame, Gauge, Gavel, GitBranch,
  GitCompareArrows, Globe, GraduationCap, HandCoins, Handshake, HeartPulse,
  HelpCircle, Home, Hourglass, Landmark, Layers, Layers3,
  Leaf, LineChart, Link, ListChecks, Map, MapPin,
  MessageCircle, Minus, Package, Percent, Phone, PieChart,
  PiggyBank, Receipt, RefreshCw, RotateCcw, Scale, ScrollText,
  Search, Share2, Shield, ShieldAlert, ShieldCheck, Smartphone,
  Sparkles, Split, SplitSquareHorizontal, Sprout, Store, Target,
  Timer, TrendingDown, TrendingUp, TriangleAlert, Truck, Umbrella,
  User, UserCheck, UserMinus, UserX, Users, Vote,
  Wallet, Warehouse, Waves, XCircle, Zap,
};

export const FALLBACK_CARD_ICON: LucideIcon = HelpCircle;
