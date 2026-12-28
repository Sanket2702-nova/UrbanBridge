# ABSTRACT
## UrbanBridge: AI-Powered Urban Management System

**Prepared By:** Sanket Gala  
**Project Type:** IM.Sc. IT Capstone Project  

---

Rapid urbanization strains municipal grievance systems that rely on manual routing and fragmented workflows, causing slow issue resolution and low transparency. UrbanBridge is an AI-powered urban management web application that connects citizens, municipal administrators, and department field officers in a unified, real-time governance platform.

Built as an installable Progressive Web App featuring a Web App Manifest, custom icons, a Service Worker, and a one-click install button, the frontend uses React 18, Vite, Tailwind CSS, Recharts, Lucide React, HTML5 Canvas photo watermarking, and Leaflet with OpenStreetMap and Nominatim geocoding. The backend runs on PHP 8.3+ and Laravel 13 with Laravel Sanctum authentication, role-based access middleware, and SQLite (plus MySQL and PostgreSQL support), containerized via Docker with FrankenPHP and Caddy and deployed on Vercel Services.

Citizens report categorized civic issues with map pins and photos while a Google Gemini 1.5 Flash AI engine and multi-turn chatbot handle automated triage, priority prediction, and guided filing. Interactive analytics, live weather and AQI telemetry (CPCB, WeatherAPI, WAQI, Open-Meteo), and an Emergency SOS hub complete a proactive civic management workflow.
