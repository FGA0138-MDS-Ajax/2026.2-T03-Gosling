import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './hooks/useAuth'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import OrganizationPublicPage from './pages/OrganizationPublicPage'
import OrganizationSignupPage from './pages/OrganizationSignupPage'
import ProjetoSocialLoginPage from './pages/ProjetoSocialLoginPage'
import ProjetoSocialSignupPage from './pages/ProjetoSocialSignupPage'
import VolunteerSignupPage from './pages/VolunteerSignupPage'
import VagasPage from './pages/VagasPage'
import AdminLoginPage from './pages/AdminLoginPage'
import ProfileChoicePage from './pages/ProfileChoicePage'
import VagaDetailsPage from './pages/VagaDetailsPage'
import styles from './pages/Auth.module.css'

const OrganizationProfilePage = lazy(() => import('./pages/OrganizationProfilePage'))
const OrganizationVagasPage = lazy(() => import('./pages/OrganizationVagasPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const VolunteerProfilePage = lazy(() => import('./pages/VolunteerProfilePage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const AgendaPage = lazy(() => import('./pages/AgendaPage'))
const NotificacoesPage = lazy(() => import('./pages/NotificacoesPage'))
const AdminModeracaoPage = lazy(() => import('./pages/AdminModeracaoPage'))
const PortalRecursosPage = lazy(() => import('./pages/PortalRecursosPage'))
const CandidaturasPage = lazy(() => import('./pages/CandidaturasPage'))
const TriagemPage = lazy(() => import('./pages/TriagemPage'))
const ContaSuspensaPage = lazy(() => import('./pages/ContaSuspensaPage'))

export default function App() {
  const { usuario } = useAuth()
  return (
    <Suspense fallback={<main className={styles.status} aria-busy="true"><p role="status">Carregando página…</p></main>}>
      {/* Conta suspensa pela moderação: qualquer endereço leva à tela de suspensão. */}
      {usuario?.suspensa ? <ContaSuspensaPage /> : <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/vagas" element={<VagasPage />} />
        <Route path="/vagas/:id" element={<VagaDetailsPage />} />
        <Route path="/organizacoes/:id" element={<OrganizationPublicPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/recorrer" element={<PortalRecursosPage />} />
        <Route path="/login/projeto-social" element={<ProjetoSocialLoginPage />} />
        <Route path="/cadastro" element={<ProfileChoicePage />} />
        <Route path="/cadastro/voluntario" element={<VolunteerSignupPage />} />
        <Route path="/cadastro/organizacao" element={<OrganizationSignupPage />} />
        <Route path="/cadastro/projeto-social" element={<ProjetoSocialSignupPage />} />
        <Route element={<ProtectedRoute perfil="VOLUNTARIO" />}>
          <Route path="/voluntario" element={<ProfilePage />} />
          <Route path="/voluntario/perfil" element={<VolunteerProfilePage />} />
          <Route path="/voluntario/agenda" element={<AgendaPage />} />
          <Route path="/voluntario/candidaturas" element={<CandidaturasPage />} />
          <Route path="/voluntario/horas" element={<CandidaturasPage historico />} />
          <Route path="/voluntario/notificacoes" element={<NotificacoesPage />} />
        </Route>
        <Route element={<ProtectedRoute perfil="ORGANIZACAO" />}>
          <Route path="/organizacao" element={<ProfilePage />} />
          <Route path="/organizacao/perfil" element={<OrganizationProfilePage />} />
          <Route path="/organizacao/vagas" element={<OrganizationVagasPage />} />
          <Route path="/organizacao/vagas/:id/candidaturas" element={<TriagemPage />} />
          <Route path="/organizacao/notificacoes" element={<NotificacoesPage />} />
        </Route>
        <Route element={<ProtectedRoute perfil="ADMINISTRADOR" loginPath="/admin/login" />}>
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/denuncias" element={<AdminModeracaoPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>}
    </Suspense>
  )
}
