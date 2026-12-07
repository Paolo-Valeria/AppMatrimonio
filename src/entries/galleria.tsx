import { mountPage } from '../app/mountPage'
import { PagePlaceholder } from '../components/ui/PagePlaceholder'
import { gallery } from '../content/wedding'

mountPage(() => <PagePlaceholder title={gallery.title} note="Galleria condivisa — in arrivo." />)
