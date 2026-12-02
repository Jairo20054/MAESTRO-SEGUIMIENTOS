import { BackupImport } from "@/components/backup-import";
import { LegacyMigration } from "@/components/legacy-migration";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Respaldo y migración" };

export default function BackupPage() {
  return (
    <div className="page-wrap narrow-page">
      <PageHeader
        eyebrow="Cuenta"
        title="Respaldo y migración"
        description="Detecta datos históricos sin borrarlos y conserva una copia antes de transformar cualquier registro."
      />
      <section className="panel section-block"><h2>Respaldo de tu cuenta</h2><p>Exporta las tablas de tu cuenta en un archivo JSON versionado. Guarda el archivo en un lugar privado; contiene información personal. No incluye credenciales ni archivos adjuntos.</p><a className="primary-button" href="/api/backup" download>Descargar respaldo JSON</a></section>
      <BackupImport />
      <LegacyMigration />
      <section className="panel section-block">
        <p className="eyebrow">Fuente de verdad</p>
        <h2>Supabase PostgreSQL</h2>
        <p className="page-description">
          Los módulos nuevos leen y escriben en tu cuenta. El almacenamiento local se reserva para
          recuperación temporal y tolerancia offline; nunca contiene contraseñas, tokens ni claves
          privadas.
        </p>
      </section>
    </div>
  );
}
