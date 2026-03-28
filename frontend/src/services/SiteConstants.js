import { v1 as uuidv1 } from 'uuid';

// Get or generate a persistent site ID for this client
let siteId = localStorage.getItem('siteId');
if (!siteId) {
    siteId = uuidv1();
    localStorage.setItem('siteId', siteId);
}

// Export the persistent site ID as the single source of truth
export { siteId };
