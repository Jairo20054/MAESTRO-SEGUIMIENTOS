export const templates = {
  blank: "",
  daily: "# Plan diario\n\n## Tres prioridades\n- [ ] \n- [ ] \n- [ ] \n\n## Agenda\n\n## Cierre\n¿Qué logré?\n¿Qué queda pendiente?",
  weekly: "# Revisión semanal\n\n## Logros\n\n## Pendientes\n\n## Aprendizajes\n\n## Próximos pasos",
  project: "# Proyecto\n\n## Resultado esperado\n\n## Entregables\n- [ ] \n\n## Riesgos\n\n## Siguiente acción",
  work: "# Seguimiento laboral\n\n## Compromisos\n- [ ] \n\n## Bloqueos\n\n## Resultados y evidencias",
  study: "# Sesión de estudio\n\n## Tema\n\n## Explicación con mis palabras\n\n## Preguntas de repaso\n\n## Próxima revisión",
  languages: "# Idiomas\n\n## Vocabulario\n\n## Ejemplos propios\n\n## Gramática\n\n## Shadowing",
  budget: "# Presupuesto mensual\n\n## Ingresos\n\n## Gastos fijos\n\n## Gastos variables\n\n## Ahorro",
  fiveS: "# Sistema 5S\n\n- [ ] Clasificar (Seiri)\n- [ ] Ordenar (Seiton)\n- [ ] Limpiar (Seiso)\n- [ ] Estandarizar (Seiketsu)\n- [ ] Mantener (Shitsuke)\n\n## Evidencias y mejora",
  phva: "# Ciclo PHVA\n\n## Planear\n\n## Hacer\n\n## Verificar\n\n## Actuar",
  bible: "# SOIA\n\n## Selección del pasaje\n\n## Observación\n\n## Interpretación\n\n## Aplicación\n\n## Oración",
  decision: "# Registro de decisión\n\n## Contexto\n\n## Alternativas\n\n## Decisión y razones\n\n## Fecha de revisión",
} as const;
export const templateLabels:Record<keyof typeof templates,string>={
  blank:"Página en blanco",daily:"Plan diario",weekly:"Revisión semanal",project:"Proyecto",work:"Seguimiento laboral",study:"Estudio / Feynman",languages:"Idiomas",budget:"Presupuesto mensual",fiveS:"Sistema 5S",phva:"Ciclo PHVA",bible:"Estudio bíblico SOIA",decision:"Registro de decisiones"
};
