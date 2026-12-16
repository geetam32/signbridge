import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EmergencyPage } from '../pages/EmergencyPage';
import { RecognitionPipeline } from '../services/ai/signClassifier';

describe('EmergencyPage & Confidence Gating', () => {
  it('renders all 9 required emergency phrases without requiring camera', () => {
    render(
      <MemoryRouter>
        <EmergencyPage />
      </MemoryRouter>
    );
    expect(screen.getAllByText('I need help.').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('I need a doctor.')).toBeInTheDocument();
    expect(screen.getByText('I need water.')).toBeInTheDocument();
    expect(screen.getByText('I am in pain.')).toBeInTheDocument();
    expect(screen.getByText('Please contact my family.')).toBeInTheDocument();
    expect(screen.getByText('I cannot hear you.')).toBeInTheDocument();
    expect(screen.getByText('Please write your message.')).toBeInTheDocument();
    expect(screen.getByText('Please contact an interpreter.')).toBeInTheDocument();
    expect(screen.getByText('I am lost.')).toBeInTheDocument();
  });

  it('returns waiting_for_hands when no hands are detected', async () => {
    const pipeline = new RecognitionPipeline();
    const res = await pipeline.processFrame(null, 30, {
      confidenceThreshold: 0.72,
      unknownThreshold: 0.45,
      duplicateCooldownMs: 1400,
    });
    expect(res.status).toBe('waiting_for_hands');
    expect(res.acceptedGloss).toBeNull();
  });
});
