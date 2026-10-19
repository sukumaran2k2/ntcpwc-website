#!/usr/bin/env node
'use strict';

/**
 * Seed script — imports hardcoded JSX data into Strapi via the REST API.
 * Run AFTER `npm run develop` is running: node scripts/seed.js
 */

const axios = require('axios');
const path = require('path');

const CMS_URL = process.env.STRAPI_URL || 'http://localhost:1337';
const ADMIN_EMAIL = process.env.STRAPI_ADMIN_EMAIL || 'admin@ntcpwc.iitm.ac.in';
const ADMIN_PASSWORD = process.env.STRAPI_ADMIN_PASSWORD || 'Admin@ntcpwc2024';

let jwt = '';
const api = axios.create({ baseURL: CMS_URL });

async function login() {
  const res = await api.post('/api/auth/local', { identifier: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  jwt = res.data.jwt;
  api.defaults.headers.common['Authorization'] = `Bearer ${jwt}`;
  console.log('✓ Logged in');
}

async function adminLogin() {
  const res = await api.post('/admin/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  const adminJwt = res.data.data?.token;
  api.defaults.headers.common['Authorization'] = `Bearer ${adminJwt}`;
  console.log('✓ Admin logged in');
}

async function create(endpoint, data) {
  try {
    const res = await api.post(`/api/${endpoint}`, { data });
    console.log(`  ✓ Created ${endpoint}: ${data.title || data.name}`);
    return res.data.data;
  } catch (err) {
    console.error(`  ✗ Failed ${endpoint}: ${err.response?.data?.error?.message || err.message}`);
  }
}

const services = [
  { name: 'Preparation of Detailed Project Report (DPR)', slug: 'dpr', tag: 'Engineering', summary: 'Comprehensive DPR preparation for port and waterway infrastructure projects.', reviewStatus: 'approved' },
  { name: 'Hydraulic Modelling & Studies', slug: 'hydraulic-modelling', tag: 'Research', summary: 'Physical and numerical hydraulic modelling for coastal and port engineering.', reviewStatus: 'approved' },
  { name: 'Coastal & Nearshore Studies', slug: 'coastal-studies', tag: 'Research', summary: 'Coastal erosion, sediment transport, and shoreline management studies.', reviewStatus: 'approved' },
  { name: 'Environmental Impact Assessment', slug: 'eia', tag: 'Assessment', summary: 'EIA for maritime infrastructure projects.', reviewStatus: 'approved' },
  { name: 'Training & Capacity Building', slug: 'training-capacity', tag: 'Training', summary: 'Specialized training programs for port and waterway professionals.', reviewStatus: 'approved' },
];

const people = [
  { name: 'Prof. V. Sundar', slug: 'v-sundar', designation: 'Director', group: 'leadership', reviewStatus: 'approved' },
  { name: 'Dr. S. A. Sannasiraj', slug: 's-a-sannasiraj', designation: 'Professor', group: 'faculty', reviewStatus: 'approved' },
  { name: 'Dr. K. Murali', slug: 'k-murali', designation: 'Professor', group: 'faculty', reviewStatus: 'approved' },
];

const jobOpenings = [
  {
    title: 'Project Engineer (Civil)',
    slug: 'project-engineer-civil',
    type: 'project_staff',
    department: 'Coastal Engineering',
    qualification: "B.E./B.Tech in Civil Engineering with specialization in coastal/ocean engineering. M.Tech preferred.",
    experience: '2-5 years',
    deadline: '2024-12-31',
    vacancies: 2,
    isOpen: true,
    reviewStatus: 'approved',
  },
  {
    title: 'Research Associate',
    slug: 'research-associate',
    type: 'contract',
    department: 'Hydraulics',
    qualification: 'M.Tech / Ph.D in Ocean Engineering or related field.',
    experience: '0-3 years',
    deadline: '2024-11-30',
    vacancies: 1,
    isOpen: true,
    reviewStatus: 'approved',
  },
];

const news = [
  {
    title: 'NTCPWC Signs MoU with Major Port Trust',
    slug: 'ntcpwc-mou-major-port-trust',
    category: 'news',
    date: '2024-09-15',
    summary: 'NTCPWC signed a memorandum of understanding to provide technical consultancy for port expansion projects.',
    reviewStatus: 'approved',
  },
  {
    title: 'National Workshop on Coastal Resilience',
    slug: 'workshop-coastal-resilience-2024',
    category: 'event',
    date: '2024-10-01',
    summary: 'A two-day national workshop on coastal resilience and climate adaptation was held at NTCPWC, IIT Madras.',
    reviewStatus: 'approved',
  },
];

async function seed() {
  try {
    await adminLogin();
    console.log('\nSeeding Services...');
    for (const s of services) await create('services', s);
    console.log('\nSeeding People...');
    for (const p of people) await create('persons', p);
    console.log('\nSeeding Job Openings...');
    for (const j of jobOpenings) await create('job-openings', j);
    console.log('\nSeeding News...');
    for (const n of news) await create('news-items', n);
    console.log('\n✅ Seed complete!');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
