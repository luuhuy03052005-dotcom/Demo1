export interface AiGatewayStatus {
  readonly enabled: boolean;
  readonly model: string | null;
}

export interface AiGateway {
  getStatus(): AiGatewayStatus;
}
