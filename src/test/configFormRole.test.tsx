import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import ConfigForm from '../components/config/ConfigForm'
import { DEFAULT_DEVICE_VARS, type SerialDeviceInfo } from '../types'

// `get role` answers with the firmware's getRole(): "repeater", "room_server" or
// "sensor" (examples/*/MyMesh.h, SensorMesh.h). The room server settings must key
// on that exact string.

function renderForm(role: string) {
  const vars = { ...DEFAULT_DEVICE_VARS }
  const device: SerialDeviceInfo = {
    version: 'v1.19.0', clock: '', role, pubKey: '', prvKey: '', password: '', vars, varsDevice: { ...vars },
  }
  const noop = () => {}
  render(
    <ConfigForm
      device={device} busy="" presets={[]} showAdvanced={false} onToggleAdvanced={noop}
      onUpdate={noop} onSave={noop} onSendAdvert={noop} onStartOta={noop} onReboot={noop}
      onFactoryReset={noop} onSyncClock={noop} onSendCommand={async () => ''}
      onExport={noop} onImport={noop} onReadMqtt={async () => {}}
    />,
  )
}

describe('ConfigForm room server section', () => {
  it('shows for the role a room server reports', () => {
    renderForm('room_server')
    expect(screen.getByLabelText('Enable repeat')).toBeInTheDocument()
  })

  it('stays hidden on a repeater', () => {
    renderForm('repeater')
    expect(screen.queryByLabelText('Enable repeat')).toBeNull()
  })
})
