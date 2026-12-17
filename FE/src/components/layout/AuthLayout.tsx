import { Outlet } from 'react-router'

/*
  Login, Register and Forgot password are each a full-screen scene that draws its own
  background, card and entrance animation. So this layout only has to stay out of the way:
  no card, no key-based remount, no transform. A transform on a wrapper would trap the pages'
  `fixed inset-0` scenes inside it while it animates, which showed up as a half-second
  "broken page" flash on every navigation.
  The background colour matches the pages, so there is no colour flash between routes either.
*/
export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-[#0f1f17]">
      <Outlet />
    </div>
  )
}
