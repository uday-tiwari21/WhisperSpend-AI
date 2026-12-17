import {
  ArrowLeftRight,
  HandCoins,
  LayoutDashboard,
  PiggyBank,
  Settings,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  /** Compact label for the mobile tab bar, where six full names do not fit. */
  shortLabel: string
  icon: LucideIcon
  description: string
}

// Single source of truth for navigation: the sidebar, the mobile tab bar
// and the routes are all generated from this list.
export const navItems: NavItem[] = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    shortLabel: 'Home',
    icon: LayoutDashboard,
    description: 'Your income, expenses and balances at a glance.',
  },
  {
    to: '/transactions',
    label: 'Transactions',
    shortLabel: 'Activity',
    icon: ArrowLeftRight,
    description: 'Search, filter and review every transaction.',
  },
  {
    to: '/accounts',
    label: 'Accounts',
    shortLabel: 'Accounts',
    icon: Wallet,
    description: 'Cash, bank accounts, wallets and cards.',
  },
  {
    to: '/debts',
    label: 'Debts',
    shortLabel: 'Debts',
    icon: HandCoins,
    description: 'Money you owe and money owed to you.',
  },
  {
    to: '/budgets',
    label: 'Budgets',
    shortLabel: 'Budgets',
    icon: PiggyBank,
    description: 'Monthly and category budgets with progress.',
  },
  {
    to: '/settings',
    label: 'Settings',
    shortLabel: 'Settings',
    icon: Settings,
    description: 'Profile, currency, timezone and preferences.',
  },
]