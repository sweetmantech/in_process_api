import {
  createWayfinderClient,
  PreferredWithFallbackRoutingStrategy,
  RoundRobinRoutingStrategy,
  StaticGatewaysProvider,
} from '@ar.io/wayfinder-core';
import gateways from './gateways';

const wayfinderClient = createWayfinderClient({
  logger: {
    debug: () => {},
    info: () => {},
    warn: console.warn,
    error: console.error,
  },
  routingSettings: {
    strategy: new PreferredWithFallbackRoutingStrategy({
      preferredGateway: 'https://turbo-gateway.com',
      fallbackStrategy: new RoundRobinRoutingStrategy({
        gatewaysProvider: new StaticGatewaysProvider({ gateways }),
      }),
    }),
  },
  verificationSettings: {
    enabled: false,
  },
});

export default wayfinderClient;
