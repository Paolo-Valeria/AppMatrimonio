import { mountPage } from '../app/mountPage'
import { PagePlaceholder } from '../components/ui/PagePlaceholder'
import { gift } from '../content/wedding'

mountPage(() => <PagePlaceholder title={gift.title} note="Pagina donazioni — in arrivo." />)
