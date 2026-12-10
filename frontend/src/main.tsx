import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import 'leaflet/dist/leaflet.css'
import './index.css'
import Layout from './components/Layout'
import Home from './pages/Home'
import Listings from './pages/Listings'
import ListingDetail from './pages/ListingDetail'
import { ForgotPassword, Login, Register, ResetPassword, VerifyOtp } from './pages/Auth'
import OwnerOnboarding from './pages/OwnerOnboarding'
import PostListing from './pages/PostListing'
import { OwnerDashboard, OwnerEnquiries, OwnerLayout, OwnerListings, OwnerReviews, OwnerSettings, OwnerVerification } from './pages/Owner'
import { Account, Saved } from './pages/Student'
import { NotFound, Safety, StyleGuide } from './pages/Misc'
import { AuthProvider } from './lib/auth'
import RequireAuth from './components/RequireAuth'
import { backgroundOf, isAuthPath } from './lib/authRoutes'

/**
 * Auth pages (/login, /register, /verify, /forgot, /reset) open as a popup.
 * The normal routes render the page behind it (`background` from history
 * state, or the home page when the URL was opened directly).
 */
function AppRoutes() {
  const location = useLocation()
  const authOpen = isAuthPath(location.pathname)
  const page = authOpen ? (backgroundOf(location) ?? '/') : location
  const pagePath = typeof page === 'string' ? page : page.pathname
  useEffect(() => { window.scrollTo(0, 0) }, [pagePath]) // opening the popup must not scroll the page behind

  return (
    <>
      <Routes location={page}>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="search" element={<Listings />} />
          <Route path="listing/:id" element={<ListingDetail />} />
          <Route path="saved" element={<Saved />} />
          <Route element={<RequireAuth />}>
            <Route path="account" element={<Account />} />
          </Route>
          <Route path="safety" element={<Safety />} />
          <Route path="styleguide" element={<StyleGuide />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route element={<RequireAuth roles={['OWNER']} />}>
          <Route path="owner/onboarding" element={<OwnerOnboarding />} />
          <Route path="owner/listings/new" element={<PostListing />} />
          <Route path="owner" element={<OwnerLayout />}>
            <Route index element={<OwnerDashboard />} />
            <Route path="listings" element={<OwnerListings />} />
            <Route path="reviews" element={<OwnerReviews />} />
            <Route path="enquiries" element={<OwnerEnquiries />} />
            <Route path="verification" element={<OwnerVerification />} />
            <Route path="settings" element={<OwnerSettings />} />
          </Route>
        </Route>
      </Routes>
      {authOpen && (
        <Routes>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="verify" element={<VerifyOtp />} />
          <Route path="forgot" element={<ForgotPassword />} />
          <Route path="reset" element={<ResetPassword />} />
        </Routes>
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)