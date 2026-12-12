import {FC} from "react";
import NotificationItemComponent from "./NotificationItem.component";
import {EegNotification} from "../../models/eeg.model";
import {NotificationEntry} from "./MailReport.functions";

import "./NotificationLayout.component.scss"

interface NotificationLayoutComponentProps {
  notifications: NotificationEntry[]
}

const NotificationLayoutComponent: FC<NotificationLayoutComponentProps> = ({notifications}) => {

  return (
    <div className={"notification-main"}>
      {/* the id keeps the state of a card (e.g. a data check) with its notification when the list is reloaded */}
      {notifications.map(n => (
        <NotificationItemComponent key={n.key ?? (n.notification as EegNotification).id} type={n.type} process={n.process} date={n.date} notification={n.notification}/>
      ))}
    </div>
  )
}

export default NotificationLayoutComponent