import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import OrganizationProfilePage from './pages/OrganizationProfilePage'
import OrganizationPublicPage from './pages/OrganizationPublicPage'
import OrganizationVagasPage from './pages/OrganizationVagasPage'
import ProfilePage from './pages/ProfilePage'
import OrganizationSignupPage from './pages/OrganizationSignupPage'
import ProjetoSocialLoginPage from './pages/ProjetoSocialLoginPage'
import ProjetoSocialSignupPage from './pages/ProjetoSocialSignupPage'
import VolunteerProfilePage from './pages/VolunteerProfilePage'
import VolunteerSignupPage from './pages/VolunteerSignupPage'
import VagasPage from './pages/VagasPage'
import AdminLoginPage from './pages/AdminLoginPage'
import AdminPage from './pages/AdminPage'
import ProfileChoicePage from './pages/ProfileChoicePage'
import VagaDetailsPage from './pages/VagaDetailsPage'
import AgendaPage from './pages/AgendaPage'
import NotificacoesPage from './pages/NotificacoesPage'
import AdminModeracaoPage from './pages/AdminModeracaoPage'
import PortalRecursosPage from './pages/PortalRecursosPage'
import CandidaturasPage from './pages/CandidaturasPage'
import TriagemPage from './pages/TriagemPage'

export default function App() {
  return (
    <Routes>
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
    </Routes>
  )
}
