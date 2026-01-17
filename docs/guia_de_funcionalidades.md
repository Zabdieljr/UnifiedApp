# Guía de Expedición UnifiedApp: Compendio de Funcionalidades

Este documento proporciona una visión integral de todas las características, módulos y componentes técnicos que conforman el ecosistema de UnifiedApp.

---

## 🏗️ Núcleo de la Comunidad (Community Hub)

El corazón social de la plataforma, diseñado para la interacción y el intercambio de conocimientos.

### 1. Feed de la Comunidad (Community Feed)
- **Propósito**: Espacio centralizado para publicaciones, actualizaciones y discusiones.
- **Funcionalidades**: Creación de posts con imágenes, filtros por categorías, ordenamiento por relevancia o fecha, y sistema de "likes" y comentarios.

### 2. Directorio de Miembros (Members Directory)
- **Propósito**: Conectar a los usuarios con otros granjeros, expertos y entusiastas.
- **Funcionalidades**: Búsqueda avanzada de perfiles, sistema de seguimiento (follow/unfollow), mensajería directa e inteligencia para sugerir conexiones ("Personas que podrías conocer").

### 3. Temas y Categorías (Topics)
- **Propósito**: Organización del conocimiento por áreas de interés específicas.
- **Funcionalidades**: Navegación jerárquica de temas y suscripción a categorías específicas para personalizar el feed.

---

## 🛍️ Negocios y Comercio (Business & Shop)

Herramientas para la monetización de productos y servicios, junto con la gestión financiera del usuario.

### 1. Tienda (The Shop)
- **Propósito**: Plataforma de comercio electrónico integrada.
- **Funcionalidades**: Catálogo de productos premium, carruseles destacados, testimonios de clientes y banners promocionales configurables.

### 2. Créditos y Facturación (Credits & Billing)
- **Propósito**: Gestión de la moneda interna "Aether Credits" y suscripciones.
- **Funcionalidades**: Billetera digital para compra de créditos, historial de transacciones, planes de suscripción y gestión de métodos de pago.

### 3. Patrocinadores (Sponsors)
- **Propósito**: Visibilidad para socios estratégicos.
- **Funcionalidades**: Directorio de patrocinadores con logotipos, enlaces y estatus verificado.

---

## 🎓 Academia y Herramientas Inteligentes

Módulos educativos y utilidades impulsadas por inteligencia artificial.

### 1. Academia (Academy)
- **Propósito**: Centro de aprendizaje estructurado.
- **Funcionalidades**: Cursos gratuitos y de pago organizados por niveles, seguimiento de progreso personal y obtención de certificados.

### 2. Consultas por Vídeo (Video Consultations)
- **Propósito**: Conexión humana directa con expertos de la industria.
- **Funcionalidades**: Reserva de sesiones 1-a-1, interfaz de vídeo en vivo integrada y sistema de calificación de expertos.

### 3. Herramientas de IA y Pestañas Técnicas
- **Consultor IA**: Asistente 24/7 para dudas agrícolas y técnicas.
- **Identificación de Plagas (Pest ID)**: Uso de visión artificial para identificar plagas mediante fotos.
- **Fase Lunar (Moon Phase)**: Rastreo de ciclos lunares críticos para prácticas agrícolas tradicionales.

---

## 🛠️ Herramientas de Gestión (Creator & Admin Studio)

Paneles de control de alto nivel para creadores de contenido y administradores.

### 1. Estudio de Cursos (Course Studio)
- **Propósito**: Herramienta de autor para crear y publicar cursos en la Academia.
- **Funcionalidades**: Constructor de currículos, gestión de lecciones multimedia y analíticas de estudiantes.

### 2. Panel del Experto (Expert Dashboard)
- **Propósito**: Oficina digital para consultores verificados.
- **Funcionalidades**: Gestión de disponibilidad para llamadas, seguimiento de ganancias en créditos y métricas de reputación.

### 3. Panel Administrativo (Admin Hub)
- **Propósito**: Control total sobre la seguridad, roles y configuración de la tienda.
- **Funcionalidades**: Gestión de roles de usuario, supervisión de pedidos y personalización de la interfaz global.

---

> [!NOTE]
> **Arquitectura Técnica**: UnifiedApp está construida con Next.js (App Router), Tailwind CSS y Firebase (Firestore, Auth, Storage). Utiliza un sistema de permisos basado en roles para asegurar que cada usuario acceda solo a las herramientas permitidas por su perfil.
