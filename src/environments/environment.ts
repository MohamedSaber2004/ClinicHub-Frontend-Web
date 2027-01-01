export interface FirebaseEnvironmentConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId: string;
  vapidKey: string;
}

export interface PusherEnvironmentConfig {
  key: string;
  cluster: string;
}

export interface AppEnvironment {
  production: boolean;
  apiBaseUrl: string;
  apiVersion: string;
  filesBaseUrl: string;
  googleMapsApiKey: string;
  firebase: FirebaseEnvironmentConfig;
  pusher: PusherEnvironmentConfig;
}

export const environment: AppEnvironment = {
  production: false,
  apiBaseUrl: '',
  apiVersion: 'v1',
  filesBaseUrl: '',
  googleMapsApiKey: 'AIzaSyD0zRl4KKc394VUOG46r1QGTwVLH8Tu_do',
  firebase: {
    apiKey: 'AIzaSyBDxnZgDSspKUrcjdao39rfTL7PTgoW1DU',
    authDomain: 'doctory-1aca1.firebaseapp.com',
    projectId: 'doctory-1aca1',
    storageBucket: 'doctory-1aca1.firebasestorage.app',
    messagingSenderId: '1077893614286',
    appId: '1:1077893614286:web:be3f460b60b1dd290c9e9f',
    measurementId: 'G-FQGVDLQC6Q',
    vapidKey: '',
  },
  pusher: {
    key: '9b5941864596e85a6f57',
    cluster: 'eu',
  },
};
