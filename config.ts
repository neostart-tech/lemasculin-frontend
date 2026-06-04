const config = {
   app_local:true,
   api_dev_url:"http://localhost:8001/api",
   api_prod_url:"https://api.lemasculin.com/api",
   file_dev_url:"http://localhost:8001",
   file_prod_url:"https://api.lemasculin.com"
} as const;

export const getFileUrl = (path: any): string => {
    if (!path) return '';
    // Si c'est un objet (ex: File), on ne peut pas le parser
    if (typeof path !== 'string') return '';

    // Correction automatique pour les anciennes URLs enregistrées sans le port 8001
    if (path.includes('localhost/storage/')) {
        path = path.replace('http://localhost/', '');
    }

    // Si c'est déjà une URL absolue correcte, on la retourne directement
    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }
    
    // Sinon on construit l'URL complète
    const baseUrl = config.app_local ? config.file_dev_url : config.file_prod_url;
    // On s'assure qu'il n'y a pas de double slash
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    
    return `${baseUrl}/${cleanPath}`;
};

export default config;