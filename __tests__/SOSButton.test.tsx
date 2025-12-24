import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { SOSButton } from '../src/components/SOSButton';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';

// Mock dependencies
jest.mock('expo-linking', () => ({
    openURL: jest.fn(),
}));

jest.mock('expo-location', () => ({
    getCurrentPositionAsync: jest.fn(() => Promise.resolve({ coords: { latitude: -36.8485, longitude: 174.7633 } })),
}));

describe('SOSButton', () => {
    it('should NOT trigger call on short press', () => {
        const { getByTestId } = render(<SOSButton />);
        const button = getByTestId('sos-button');

        fireEvent.press(button);

        expect(Linking.openURL).not.toHaveBeenCalled();
    });

    it('should trigger call and get location on long press', async () => {
        const { getByTestId } = render(<SOSButton />);
        const button = getByTestId('sos-button');

        // Simulate long press
        fireEvent(button, 'onLongPress');

        await waitFor(() => {
            expect(Location.getCurrentPositionAsync).toHaveBeenCalled();
            expect(Linking.openURL).toHaveBeenCalledWith('tel:111');
        });
    });
});
