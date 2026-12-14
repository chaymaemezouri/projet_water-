import { createBrowserRouter } from 'react-router-dom'
import { EmptyState } from '../components/page-header.tsx'
import { AppShell } from '../layouts/app-shell.tsx'
import { DashboardPage } from '../modules/dashboard/DashboardPage.tsx'
import { HomePage } from '../modules/home/HomePage.tsx'
import { DataCenterPage } from '../modules/data-center/DataCenterPage.tsx'
import { MapPage } from '../modules/geospatial/MapPage.tsx'
import { IntegratedPage } from '../modules/integrated-view/IntegratedPage.tsx'
import { AdminPage, AiPage, AlertDetailPage, AlertsPage, AnalyticsPage, AssistantPage, IncidentDetailPage, IncidentsPage, IotPage, ReportsPage, ScenariosPage } from '../modules/platform/PlatformPages.tsx'
import { DamsPage, InfrastructureDetailPage, ReservoirsPage } from '../modules/storage/InfrastructurePages.tsx'
import { AutonomyPage, AvailabilityPage, BalancePage, InflowsPage, LevelsPage, LossesPage, MaintenancePage, OptimizationPage, OutflowsPage, ShortagesPage, SimulationPage, StorageForecastsPage, StorageReportsPage, VolumesPage } from '../modules/storage/PlanningPages.tsx'
import { StorageDashboardPage } from '../modules/storage/StorageDashboardPage.tsx'
import { AnomaliesPage, CompliancePage, IndicesPage, StandardsPage } from '../modules/water-quality/AssessmentPages.tsx'
import { AnalysesPage, LaboratoriesPage, SampleDetailPage, SamplesPage } from '../modules/water-quality/LaboratoryPages.tsx'
import { MeasurementsPage, ParameterDetailPage, ParametersPage, PointDetailPage, PointsPage } from '../modules/water-quality/MonitoringPages.tsx'
import { ContaminationsPage, QualityForecastsPage, QualityReportsPage, ReusePage, TreatmentPage } from '../modules/water-quality/OperationsPages.tsx'
import { QualityDashboardPage } from '../modules/water-quality/QualityDashboardPage.tsx'
import { ResourceDetailPage, ResourcesPage } from '../modules/water-quality/ResourcesPages.tsx'

export const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  {
    element: <AppShell />,
    children: [
      { path: 'app', element: <DashboardPage /> },
      { path: 'quality', element: <QualityDashboardPage /> },
      { path: 'quality/resources', element: <ResourcesPage /> },
      { path: 'quality/resources/:id', element: <ResourceDetailPage /> },
      { path: 'quality/points', element: <PointsPage /> },
      { path: 'quality/points/:id', element: <PointDetailPage /> },
      { path: 'quality/parameters', element: <ParametersPage /> },
      { path: 'quality/parameters/:id', element: <ParameterDetailPage /> },
      { path: 'quality/measurements', element: <MeasurementsPage /> },
      { path: 'quality/samples', element: <SamplesPage /> },
      { path: 'quality/samples/:id', element: <SampleDetailPage /> },
      { path: 'quality/laboratories', element: <LaboratoriesPage /> },
      { path: 'quality/analyses', element: <AnalysesPage /> },
      { path: 'quality/standards', element: <StandardsPage /> },
      { path: 'quality/compliance', element: <CompliancePage /> },
      { path: 'quality/indices', element: <IndicesPage /> },
      { path: 'quality/anomalies', element: <AnomaliesPage /> },
      { path: 'quality/contaminations', element: <ContaminationsPage /> },
      { path: 'quality/treatment', element: <TreatmentPage /> },
      { path: 'quality/reuse', element: <ReusePage /> },
      { path: 'quality/forecasts', element: <QualityForecastsPage /> },
      { path: 'quality/reports', element: <QualityReportsPage /> },
      { path: 'storage', element: <StorageDashboardPage /> },
      { path: 'storage/dams', element: <DamsPage /> },
      { path: 'storage/dams/:id', element: <InfrastructureDetailPage /> },
      { path: 'storage/reservoirs', element: <ReservoirsPage /> },
      { path: 'storage/reservoirs/:id', element: <InfrastructureDetailPage /> },
      { path: 'storage/levels', element: <LevelsPage /> },
      { path: 'storage/volumes', element: <VolumesPage /> },
      { path: 'storage/inflows', element: <InflowsPage /> },
      { path: 'storage/outflows', element: <OutflowsPage /> },
      { path: 'storage/balance', element: <BalancePage /> },
      { path: 'storage/losses', element: <LossesPage /> },
      { path: 'storage/availability', element: <AvailabilityPage /> },
      { path: 'storage/autonomy', element: <AutonomyPage /> },
      { path: 'storage/forecasts', element: <StorageForecastsPage /> },
      { path: 'storage/shortages', element: <ShortagesPage /> },
      { path: 'storage/optimization', element: <OptimizationPage /> },
      { path: 'storage/simulation', element: <SimulationPage /> },
      { path: 'storage/maintenance', element: <MaintenancePage /> },
      { path: 'storage/reports', element: <StorageReportsPage /> },
      { path: 'integrated', element: <IntegratedPage /> },
      { path: 'data-center', element: <DataCenterPage /> },
      { path: 'map', element: <MapPage /> },
      { path: 'iot', element: <IotPage /> },
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: 'ai', element: <AiPage /> },
      { path: 'scenarios', element: <ScenariosPage /> },
      { path: 'alerts', element: <AlertsPage /> },
      { path: 'alerts/:id', element: <AlertDetailPage /> },
      { path: 'incidents', element: <IncidentsPage /> },
      { path: 'incidents/:id', element: <IncidentDetailPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'assistant', element: <AssistantPage /> },
      { path: 'admin', element: <AdminPage /> },
      { path: '*', element: <EmptyState title="Page introuvable" text="Ce parcours n'existe pas dans la maquette." /> },
    ],
  },
])
