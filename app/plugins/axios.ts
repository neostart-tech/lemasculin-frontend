import axios from "axios";
import config from "~~/config";
import { defineNuxtPlugin } from "#app";

const baseURL = config.app_local ? config.api_dev_url : config.api_prod_url;

export default defineNuxtPlugin((nuxtApp) => {
    axios.defaults.baseURL = baseURL;
    
    // localStorage n'est disponible que côté client (navigateur)
    if (import.meta.client) {
        const token = localStorage.getItem('lemasculin-token-col');
        if (token) {
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }
    }

    return {
        provide: {
            axios: axios
        }
    }
})


